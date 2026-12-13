import {RATE,views,backgrounds,stage,tick,two,total,start,position,blankShot,newPlan,demo,parse,check,prompt,srt} from './plan.js';
import {draw} from './art.js';
import {mix} from './sound.js';
import {movie,kit,canvas,ready,seek} from './render.js';

const $=id=>document.getElementById(id), all=selector=>[...document.querySelectorAll(selector)];
const make=(tag,content)=>{const el=document.createElement(tag);el.textContent=content;return el;};
const modal=$('modal'), ctx=$('screen').getContext('2d',{alpha:false});
const fields=all('[data-p],[data-s]'),shot=()=>p.shots[i];
let p=demo(),src=p.shots.map(()=>({})),i=0,t=0,dirty=false;
let playing=false,ac,sound,frame,run=0,revision=0,busy=false,cancelled=false;
for(const [id,list] of Object.entries({view:views,art:backgrounds,state:stage})){
  list.forEach((label,k)=>$(id).add(new Option(label,k)));
}
function download(data,suffix){
  const a=make('a',''),link=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:'text/plain;charset=utf-8'}));
  a.download=(p.title.trim().replace(/[\\/:*?"<>|]/g,'_')||'Shotloom')+suffix;
  a.href=link;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(link),60000);
}
function panel(id){
  for(const b of all('[data-pane]'))b.setAttribute('aria-pressed',b.dataset.pane===id);
  for(const div of all('.panel'))div.hidden=div.id!==id;
}
for(const b of all('[data-pane]'))b.onclick=()=>panel(b.dataset.pane);

function pause(){
  run++;playing=false;cancelAnimationFrame(frame);
  if(sound){sound.stop();sound.disconnect();sound=null;}
  for(const m of src)m.picture?.pause?.();
  $('play').textContent='▶';$('play').ariaLabel='播放';
}
function showTime(){
  $('time').value=t;
  $('clock').value=t.toFixed(1)+' / '+total(p).toFixed(1)+'s';
}
function paint(){
  showTime();
  const now=++revision,{local}=position(p,t),picture=src[i].picture;
  const put=()=>{if(revision===now)draw(ctx,p,i,local,t,picture);};
  if(picture?.videoWidth){
    const at=shot().trim+local;
    if(playing){
      if(Math.abs(picture.currentTime-at)>.14&&!picture.seeking)picture.currentTime=Math.min(at,picture.duration);
      if(picture.paused&&at<picture.duration)picture.play().catch(()=>{});
    }else{
      seek(picture,at).then(put,err=>{if(revision===now)$('status').textContent=err.message;});
      return;
    }
  }
  put();
}
async function play(){
  if(playing){pause();return;}
  if(t>=total(p))choose(0);
  const id=++run;
  try{
    ac??=new AudioContext({sampleRate:RATE});await ac.resume();
    if(id!==run)return;
    const pcm=mix(p,src),buf=ac.createBuffer(2,pcm[0].length,RATE);
    pcm.forEach((channel,j)=>buf.copyToChannel(channel,j));
    sound=ac.createBufferSource();sound.buffer=buf;sound.connect(ac.destination);
    playing=true;$('play').textContent='Ⅱ';$('play').ariaLabel='暂停';
    const zero=ac.currentTime-t;sound.start(0,t);
    function loop(){
      if(id!==run)return;
      t=Math.min(total(p),ac.currentTime-zero);
      const k=position(p,t).i;
      if(k!==i){src[i].picture?.pause?.();i=k;sync();highlight();}
      if(t>=total(p)){pause();paint();return;}
      paint();frame=requestAnimationFrame(loop);
    }
    loop();
  }catch(e){pause();$('status').textContent='预览中断，请检查浏览器的声音权限。'+e.message;}
}
function highlight(){
  [...$('shots').children].forEach((el,k)=>el.setAttribute('aria-pressed',k===i));
  [...$('tracks').children].forEach((el,k)=>el.classList.toggle('on',k===i));
}
function cards(){
  const list=$('shots'),x=list.scrollLeft,y=list.scrollTop;
  list.replaceChildren();$('tracks').replaceChildren();
  p.shots.forEach((s,k)=>{
    const b=make('button',''),thumb=canvas(108),info=make('div',''),m=src[k];
    b.className='card';b.onclick=()=>choose(k);
    const mid=s.seconds/2;
    draw(thumb.getContext('2d'),p,k,mid,start(p,k)+mid,m.picture,false);
    const index=make('span','SHOT  '+two(k+1));index.className='index';
    info.append(index,make('strong',s.name||'未命名'),make('small',s.seconds.toFixed(1)+'s  ·  '+stage[s.state]));
    b.append(thumb,info);list.append(b);
    const seg=make('i','');seg.style.flex=s.seconds;$('tracks').append(seg);
  });
  list.scrollTo(x,y);highlight();
}
function sync(){
  $('title').value=p.title;
  for(const el of fields){
    const v=el.dataset.s?shot()[el.dataset.s]:p[el.dataset.p];
    if(el.type==='checkbox')el.checked=v;else el.value=v;
  }
  const m=src[i],s=shot();
  $('whichPic').textContent=s.art!==3?'内置动画':(s.media||'尚未导入')+
    (m.seconds!=null?'　'+m.seconds.toFixed(2)+' 秒':s.media&&!m.picture?'　待重新选择':'');
  $('whichVoice').textContent=(s.voice||'无配音')+(m.voice?'　'+m.voice.duration.toFixed(2)+' 秒':s.voice?'　待重新选择':'');
  $('noVoice').disabled=!s.voice;
  document.querySelector('[data-s="trim"]').disabled=s.art!==3||!!(m.picture&&!m.seconds);
  document.querySelector('[data-s="original"]').disabled=!m.track&&!s.original;
  $('num').textContent='SHOT '+two(i+1);
  $('up').disabled=i===0;$('down').disabled=i===p.shots.length-1;
  $('add').disabled=p.shots.length>=12;$('del').disabled=p.shots.length<=1;
}
function notes(){
  const items=check(p,src),block=items.find(x=>x.level!=='warn'),box=$('notes');
  box.replaceChildren();$('issues').textContent='复核'+(items.length?' · '+items.length:'');
  $('status').textContent=block?'镜头 '+(block.i+1)+' · '+block.text:'';
  if(!items.length)box.textContent='时间与素材检查通过，请播放短片做人工复核。';
  for(const x of items){
    const b=make('button',(x.i===-1?'全片':'镜头 '+(x.i+1))+' · '+x.text);
    b.className=x.level;b.onclick=()=>x.i===-1?panel('global'):choose(x.i);box.append(b);
  }
  const n=p.shots.length,d=p.shots.filter(s=>s.state===2).length;
  $('count').textContent=n+' 镜  ·  '+total(p).toFixed(1)+'s';
  $('done').textContent='已确认　'+d+' / '+n+' 镜';$('meter').firstElementChild.style.width=100*d/n+'%';
}
function choose(k,at=start(p,k)){
  pause();i=k;t=at;$('time').max=total(p);sync();cards();paint();notes();
  const list=$('shots'),child=list.children[i];
  if(child.offsetTop-list.offsetTop<list.scrollTop||child.offsetTop-list.offsetTop+child.offsetHeight>list.scrollTop+list.clientHeight)
    list.scrollTop=child.offsetTop-list.offsetTop;
  if(child.offsetLeft-list.offsetLeft<list.scrollLeft||child.offsetLeft-list.offsetLeft+child.offsetWidth>list.scrollLeft+list.clientWidth)
    list.scrollLeft=child.offsetLeft-list.offsetLeft;
}
function discard(m){
  m.picture?.pause?.();
  if(m.url)URL.revokeObjectURL(m.url);
  delete m.picture;delete m.url;delete m.track;delete m.seconds;
}
function replace(plan,at=0){
  if(dirty&&!confirm('要放弃未保存的分镜改动吗？'))return;
  pause();src.forEach(discard);p=plan;src=p.shots.map(()=>({}));dirty=false;
  choose(0,at);panel('direct');
}
function changed(){
  dirty=true;pause();$('time').max=total(p);
  if(position(p,t).i!==i||t>=total(p))t=start(p,i);
  cards();paint();notes();
}
$('title').oninput=()=>{p.title=$('title').value;dirty=true;};
for(const el of fields){
  el.addEventListener(el.type==='text'||el.tagName==='TEXTAREA'?'input':'change',()=>{
    const obj=el.dataset.s?shot():p,key=el.dataset.s||el.dataset.p;
    let value=el.type==='checkbox'?el.checked:el.value;
    if(el.type==='number'){
      value=value===''?obj[key]:tick(Math.min(+el.max,Math.max(+el.min,+value)));
      el.value=value;
    }else if(typeof obj[key]==='number')value=Number(value);
    if(key==='art'&&value!==3){
      discard(src[i]);Object.assign(shot(),{trim:0,media:'',original:false});
    }
    obj[key]=value;
    if(key==='art'||key==='original')sync();
    changed();
  });
}
$('play').onclick=play;
$('time').oninput=()=>{
  pause();t=Number($('time').value);
  const k=position(p,t).i;if(i!==k){i=k;sync();highlight();}paint();
};
$('add').onclick=()=>{
  if(p.shots.length>=12)return;
  p.shots.splice(i+1,0,blankShot());src.splice(i+1,0,{});dirty=true;choose(i+1);panel('edit');
};
function move(k){
  if(!p.shots[k])return;
  for(const list of [p.shots,src])[list[i],list[k]]=[list[k],list[i]];
  dirty=true;choose(k);
}
$('up').onclick=()=>move(i-1);$('down').onclick=()=>move(i+1);
$('del').onclick=()=>{
  if(p.shots.length<2||!confirm('要移除此镜头和关联素材吗？'))return;
  discard(src[i]);p.shots.splice(i,1);src.splice(i,1);dirty=true;choose(Math.min(i,p.shots.length-1));
};
$('new').onclick=()=>replace(newPlan());$('demo').onclick=()=>replace(demo());
$('save').onclick=()=>{download(JSON.stringify(p,null,2)+'\n','.json');dirty=false;};
document.addEventListener('keydown',e=>{
  if(modal.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea'))return;
  if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();play();}
  if(e.key==='ArrowLeft'&&i>0)choose(i-1);
  if(e.key==='ArrowRight'&&i<p.shots.length-1)choose(i+1);
});
addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=true;}});

function message(title,text,actions=[]){
  pause();$('heading').textContent=title;$('details').textContent=text;$('actions').replaceChildren();
  for(const [label,fn,cls] of actions){
    const b=make('button',label);b.onclick=fn;b.className=cls||'';$('actions').append(b);
  }
  if(!modal.open)modal.showModal();
}
function close(){if(!busy)modal.close();else cancelled=true;}
$('close').onclick=close;
modal.oncancel=e=>{if(busy){e.preventDefault();cancelled=true;}};
async function task(title,fn){
  if(busy)return;
  message(title,'请保持此窗口在前台。',[['取消',close]]);
  const bar=make('progress','');bar.max=1;$('details').append(bar);
  busy=true;cancelled=false;
  function progress(n){if(cancelled)throw Error('操作已取消');bar.value=n;}
  try{
    const done=await fn(progress);progress(1);busy=false;modal.close();done?.();
  }catch(err){
    busy=false;
    if(cancelled)modal.close();else message('未能完成',err.message);
  }finally{paint();}
}
const decode=async f=>new OfflineAudioContext(2,1,RATE).decodeAudioData(await f.arrayBuffer());
function pick(button,id,handler){
  $(button).onclick=()=>{pause();$(id).value='';$(id).click();};
  $(id).onchange=()=>{
    const file=$(id).files[0];$(id).value='';
    if(file)task('正在载入文件',report=>handler(file,report));
  };
}
pick('open','projectFile',async file=>{
  if(file.size>1048576)throw Error('项目文件不能超过 1 MB。');
  const plan=parse(JSON.parse(await file.text()));return ()=>replace(plan);
});
pick('loadPic','picFile',async (file,progress)=>{
  if(file.size>100*1024*1024)throw Error('单个画面素材请控制在 100 MB 以内。');
  const image=file.type.startsWith('image/');
  const picture=image?new Image():make('video',''),url=URL.createObjectURL(file);
  try{
    if(!image){picture.muted=true;picture.playsInline=true;picture.preload='auto';}
    await ready(picture,image?'load':'loadeddata',()=>{picture.src=url;});
    const seconds=image?null:picture.duration;
    if(!image&&(!Number.isFinite(seconds)||seconds<1||seconds>180||!picture.videoWidth))
      throw Error('请选用时长 1 至 180 秒的可播放视频。');
    if(image&&(!picture.naturalWidth||!picture.naturalHeight))throw Error('无效的图片。');
    progress(.45);
    const track=image?null:await decode(file).catch(()=>null);
    progress(1);
    return ()=>{
      const s=shot(),m=src[i],relink=s.media===file.name&&s.art===3&&!m.picture;
      discard(m);Object.assign(m,{picture,url,seconds,track});
      if(!relink){
        s.trim=0;s.original=!!track;
        if(seconds!=null&&seconds<s.seconds){
          s.seconds=Math.floor(seconds*10)/10;
          s.to=Math.min(s.to,s.seconds);if(s.from>=s.to)s.from=0;
        }
      }
      s.art=3;s.media=file.name;dirty=true;choose(i);
      if(!image&&!track)$('whichPic').textContent+='　未读到原声。';
    };
  }catch(e){URL.revokeObjectURL(url);throw e;}
});
pick('loadVoice','voiceFile',async file=>{
  if(file.size>12*1024*1024)throw Error('配音文件大小请控制在 12 MB 以内。');
  const buffer=await decode(file);
  if(buffer.duration>10.001)throw Error('每镜最长 10 秒，请先裁短配音。');
  return ()=>{src[i].voice=buffer;shot().voice=file.name;sync();changed();};
});
$('noVoice').onclick=()=>{delete src[i].voice;shot().voice='';sync();changed();};
$('prompt').onclick=()=>{
  const text=prompt(p,i);
  message('镜头 '+two(i+1)+' · 提示词',text,[['保存 TXT',()=>download(text,'-'+two(i+1)+'.txt')],['复制',async e=>{
    try{await navigator.clipboard.writeText(text);e.target.textContent='已复制';}
    catch{const r=document.createRange();r.selectNodeContents($('details'));const s=getSelection();s.removeAllRanges();s.addRange(r);e.target.textContent='请手动复制';}
  },'primary']]);
};
function output(width){
  return task(width?'正在合成短片':'正在抽帧打包',async progress=>{
    const result=width?await movie(p,src,width,progress):{blob:await kit(p,src,progress)};
    return ()=>{
      const save=()=>download(result.blob,width?'.'+result.ext:'-review.zip');
      save();
      message('已生成 '+(width?result.ext.toUpperCase():'复核包'),'已请求浏览器下载，文件大小 '+(result.blob.size/1048576).toFixed(2)+' MB。若浏览器拦截了下载，请点击下方按钮。',[['再次下载',save],['完成',close,'primary']]);
    };
  });
}
$('reviewZip').onclick=()=>output(0);
$('out').onclick=()=>{
  const block=check(p,src).find(n=>n.level!=='warn');
  const explain=block?'请先处理第 '+(block.i+1)+' 镜问题。'+block.text:
    '优先导出 MP4，编码器不支持时尝试 WebM。配乐、字幕和音轨按当前设置合成。';
  const actions=block?[['查看复核',()=>{modal.close();choose(block.i);panel('review');},'primary']]:
    [['720 × 1280',()=>output(720),'primary'],['360 × 640',()=>output(360)]];
  actions.push(['复核包 ZIP',()=>output(0)]);
  if(!check(p,src).some(n=>n.level==='error'))actions.push(['字幕 SRT',()=>download(srt(p),'.srt')]);
  message('导出 · '+total(p)+' 秒',explain+'\n\n复核包包含分镜文字、文件名和参考帧，请检查后再分享。缺画面的镜头会标记为待补，台词时间错误时不导出字幕。',actions);
};
$('about').onclick=()=>{
  message('镜拍 Shotloom　0.1.0','① 从示例开始或新建短片。可编排 1–12 个镜头，每镜 1–10 秒。填写全片的角色与画风，再逐镜设计动作、构图和台词。\n\n② 在「剪辑」中导入本地视频、图片或配音。提示词供你复制到其他创作工具中。三段内置动画可直接播放，修改文字不会重绘角色。原声和配音会让音乐自动降低。\n\n③ 在「复核」中标记进度，导出复核包或成片。请在新版桌面 Chrome 中使用。所有导入仅保留在当前页面，保存 JSON 后再次打开请重新选择同名素材。');
  const d=make('details','');d.append(make('summary','开源许可与第三方声明'),make('pre',__LICENSE__));$('details').append(d);
};
choose(0,t);
