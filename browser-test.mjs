import {chromium} from 'playwright-core';
import {strict as assert} from 'node:assert';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile,mkdir} from 'node:fs/promises';
import {unzipSync} from 'fflate';
import {demo} from './plan.js';

const output=process.env.SAVE, fixtures=process.env.FIXTURES;
if(output)await mkdir(output,{recursive:true});
const local=name=>resolve(output,name);
const options=process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'};
const browser=await chromium.launch({headless:true,...options});
try{
  const page=await browser.newPage({viewport:{width:1340,height:868},acceptDownloads:true,offline:true});
  const errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
  page.on('console',e=>{if(e.type()==='error'){console.error(e.text());errors.push(e.text());}});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  page.on('dialog',d=>d.accept());
  const click=selector=>page.locator(selector).click();
  const action=label=>page.locator('#actions').getByText(label,{exact:true}).click();
  const value=selector=>page.locator(selector).inputValue();
  const fill=async (name,val)=>{const f=page.locator('[data-s="'+name+'"]');await f.fill(String(val));await f.blur();};
  const download=async (fn,name)=>{
    const pending=Promise.race([
      page.locator('#heading:has-text("未能完成")').waitFor({timeout:119000}).then(async()=>{throw Error(await page.locator('#details').innerText());}),
      page.waitForEvent('download',{timeout:120000})]);
    const [,file]=await Promise.all([fn(),pending]);
    if(output&&name)await file.saveAs(local(name));
    console.log(file.suggestedFilename());
    return {name:file.suggestedFilename(),data:await readFile(await file.path())};
  };
  await page.goto(pathToFileURL(resolve('dist/Shotloom.html')).href);
  await page.waitForSelector('.card',{timeout:5000});
  assert.equal(await page.locator('.card').count(),3);
  await page.locator('#time').evaluate(el=>{el.value='2.4';el.dispatchEvent(new Event('input'));});
  for(const [w,h] of [[1340,868],[1030,800],[820,1024],[390,844],[340,640]]){
    await page.setViewportSize({width:w,height:h});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout at '+w);
    if(output&&[1340,390].includes(w)){
      await page.screenshot({path:local('studio-'+w+'.png')});
      if(w===390){
        await page.locator('.editor').scrollIntoViewIfNeeded();
        await page.screenshot({path:local('editor-mobile.png')});
        await page.evaluate(()=>window.scrollTo(0,0));
      }
    }
  }
  await page.setViewportSize({width:1340,height:868});
  await click('#play');await page.waitForFunction(()=>+document.getElementById('time').value>2.6);
  await click('#play');await click('#prompt');
  assert.match(await page.locator('#details').innerText(),/小栗/);await click('#close');
  await click('#out');
  const zip=await download(()=>action('复核包 ZIP'),'Moonpost-review.zip');
  const files=unzipSync(zip.data);
  assert.equal(Object.keys(files).filter(k=>k.startsWith('frames/')).length,9);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(files['project.json'])),demo());
  await click('#close');
  if(output){
    await click('#out');const film=await download(()=>action('720 × 1280'),'Moonpost.mp4');
    assert.match(film.name,/\.mp4$/);assert.equal(film.data.toString('ascii',4,8),'ftyp');await click('#close');
  }
  await click('#add');assert.equal(await page.locator('.card').count(),4);
  await click('#up');await click('#down');await click('#del');
  await click('#new');assert.equal(await page.locator('.card').count(),1);
  await click('#out');assert.match(await page.locator('#details').innerText(),/请选择图片或视频/);
  await click('#close');await click('[data-pane="edit"]');
  const image={name:'frame.jpg',mimeType:'image/jpeg',buffer:Buffer.from(files['frames/01-in.jpg'])};
  await page.setInputFiles('#picFile',image);await page.locator('#modal').waitFor({state:'hidden'});
  await click('[data-pane="direct"]');await fill('seconds',1);await fill('from',.1);await fill('to',.9);await fill('line','测试');
  await fill('name','<b>片名</b>');assert.equal(await page.locator('.card b').count(),0);
  await click('#out');
  const sample=await download(()=>action('360 × 640'),'small-video.bin');
  assert.match(sample.name,/\.(mp4|webm)$/);assert.ok(sample.data.length>2000);await click('#close');
  const saved=await download(()=>click('#save'));
  await click('#demo');
  await page.setInputFiles('#projectFile',{name:'saved.json',mimeType:'application/json',buffer:saved.data});
  await page.waitForSelector('.card:has-text("片名")');
  assert.match(await page.locator('#status').innerText(),/frame.jpg/);
  await page.setInputFiles('#picFile',image);
  await page.waitForFunction(()=>!document.getElementById('status').textContent);
  assert.equal(await value('[data-s="seconds"]'),'1');
  if(fixtures){
    await click('#new');await click('[data-pane="edit"]');
    await page.setInputFiles('#picFile',resolve(fixtures,'trim.mp4'));
    await page.waitForSelector('#whichPic:has-text("trim.mp4")');
    assert.ok(await page.locator('[data-s="original"]').isChecked());
    await fill('trim',1);
    assert.match(await page.locator('#status').innerText(),/时长不足/);
    await click('[data-pane="direct"]');await fill('seconds',2.5);await fill('from',.3);await fill('to',1.1);await fill('line','校验');
    await click('[data-pane="edit"]');await page.setInputFiles('#voiceFile',resolve(fixtures,'voice.wav'));
    await page.waitForSelector('#whichVoice:has-text("voice.wav")');
    assert.match(await page.locator('#status').innerText(),/配音超出/);
    await click('[data-pane="direct"]');await fill('to',2.3);
    assert.equal(await page.locator('#status').innerText(),'');
    const edited=await download(()=>click('#save'));
    await click('#demo');
    await page.setInputFiles('#projectFile',{name:'edit.json',mimeType:'application/json',buffer:edited.data});
    await page.waitForSelector('#status:has-text("trim.mp4")');
    await click('[data-pane="edit"]');
    for(const [sel,file] of [['picFile','trim.mp4'],['voiceFile','voice.wav']]){
      await page.setInputFiles('#'+sel,resolve(fixtures,file));
      await page.waitForFunction(id=>!document.getElementById('modal').open&&!document.getElementById(id).innerText.includes('待重新选择'),sel==='picFile'?'whichPic':'whichVoice');
    }
    assert.equal(await value('[data-s="trim"]'),'1');
    await click('#out');await download(()=>action('360 × 640'),'trim-result.mp4');await click('#close');
  }
  assert.deepEqual(errors,[]);console.log('Offline editor checks passed.');
}finally{await browser.close();}
