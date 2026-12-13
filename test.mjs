import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {demo,newPlan,parse,check,prompt,captions,srt,sheet,start,total,position,stamp,RATE} from './plan.js';
import {mix} from './sound.js';

const sample=()=>JSON.parse(readFileSync('example.json','utf8'));
const first=f=>{const p=demo();f(p.shots[0]);return p;};
const sound=(len,fn)=>{const a=Float32Array.from({length:RATE*len},(_,j)=>fn(j/RATE));return {length:a.length,numberOfChannels:1,getChannelData:()=>a,duration:len};};
test('the documented project round-trips without data loss',()=>{
  assert.deepEqual(parse(sample()),demo());assert.deepEqual(check(demo()),[]);
  assert.equal(sheet(demo(),[]).frameCount,540);
});
test('opening a file ignores unknown keys and never resolves media links',()=>{
  const p=sample();p.script='do nothing';p.shots[0].url='file:///ignored';
  assert.deepEqual(parse(p),demo());
});
test('reject invalid project bounds, nulls and unexpected types',()=>{
  for(const value of [null,{}, {...demo(),shots:[]},{...demo(),shots:Array(13).fill(demo().shots[0])},
     {...demo(),shots:[null]}, {...demo(),music:'yes'}, {...demo(),format:'other'}])assert.throws(()=>parse(value));
  for(const [key,v] of Object.entries({name:'a'.repeat(37),line:'a'.repeat(81),art:-1,view:4,seconds:10.1,
    trim:-1,from:1.04,to:'1.6',framing:'wrong',original:0,state:NaN,place:'bad\x00'}))
    assert.throws(()=>parse(first(s=>s[key]=v)),key);
});
test('clock chooses the right shot at a cut and at end of film',()=>{
  const p=demo();p.shots.forEach((s,i)=>s.seconds=[1.1,2.3,4.5][i]);
  assert.equal(total(p),7.9);assert.equal(start(p,2),3.4);
  assert.deepEqual(position(p,3.4),{i:2,local:0});
  assert.equal(position(p,3.399).i,1);assert.equal(position(p,9).local,4.5);
});
test('skip silent shots and output absolute SRT and millisecond JSON',()=>{
  const p=first(s=>s.line='');
  assert.deepEqual(captions(p).map(c=>[c.startMs,c.endMs]),[[6800,11400],[12800,17400]]);
  assert.ok(srt(p).startsWith('1\n00:00:06,800 --> 00:00:11,400\n'));
  assert.equal(stamp(3661001),'01:01:01,001');
});
test('invalid speech windows prevent ambiguous subtitles',()=>{
  for(const t of [.1,.8,6.1]){
    const p=first(s=>s.to=t);assert.throws(()=>srt(p));assert.equal(check(p)[0].level,'error');
  }
});
test('check missing pictures, audio, trim length and rework independently',()=>{
  const p=newPlan();Object.assign(p.shots[0],{trim:1,voice:'n.wav',original:true,state:3});
  assert.equal(check(p).filter(x=>x.level==='hold').length,4);
  const m={picture:true,seconds:5.9,track:{},voice:{duration:4.1}};
  assert.equal(check(p,[m]).filter(x=>x.level==='hold').length,3);
  p.shots[0].state=1;m.seconds=6;m.voice.duration=4;
  assert.ok(check(p,[m]).every(x=>x.level==='warn'));
});
test('repeat detection requires matching action, expression and camera',()=>{
  const p=demo();p.shots[1]={...p.shots[0]};
  assert.equal(check(p).length,1);p.shots[1].view=3;assert.deepEqual(check(p),[]);
});
test('each six-part prompt includes cast, handoff and its own speech window',()=>{
  const p=demo(),text=prompt(p,1);
  assert.equal(text.split('\n').length,6);
  for(const part of [p.cast,p.shots[0].action,p.shots[1].line,'0.8–5.4'])assert.ok(text.includes(part));
});
test('music is deterministic, stereo and peak limited',()=>{
  const p=demo(),[l,r]=mix(p,[]);
  assert.equal(l.length,18*RATE);assert.notDeepEqual(l,r);assert.deepEqual(l,mix(p,[])[0]);
  assert.ok(l.some(x=>x>.1)&&l.every(x=>Math.abs(x)<=.941));
});
test('voice starts at the line cue and the original uses the source trim',()=>{
  const p=newPlan();p.music=false;
  Object.assign(p.shots[0],{original:true,trim:1,from:.3,to:1});
  const m={track:sound(6,t=>t<1?-.5:.5),voice:sound(.5,()=>.4)};
  const [l,r]=mix(p,[m]);assert.deepEqual(l,r);
  assert.ok(Math.abs(l[.2*RATE]-.15)<1e-5);assert.ok(l[.4*RATE]>.5);
  assert.ok(Math.abs(l[.9*RATE]-.15)<1e-5);
});
test('audio peak guard bounds overlapping loud channels',()=>{
  const p=newPlan();p.music=false;p.shots[0].original=true;
  const [l]=mix(p,[{voice:sound(1,()=>1),track:sound(5,()=>1)}]);
  assert.ok(l.every(v=>v<=.941)&&l.some(v=>v>.939));
});
test('the writer CLI produces the same handoff as the editor',()=>{
  for(const [mode,expected] of [['report',sheet(demo(),[])],['captions',captions(demo())],['srt',srt(demo())],
    ['prompts',demo().shots.map((_,i)=>prompt(demo(),i)).join('\n\n')+'\n']]){
    const r=spawnSync(process.execPath,['plan.mjs','example.json',mode],{encoding:'utf8'});
    assert.equal(r.status,0);assert.deepEqual(typeof expected==='string'?r.stdout:JSON.parse(r.stdout),expected);
  }
  assert.equal(spawnSync(process.execPath,['plan.mjs','package.json']).status,2);
});
test('standalone output permits only the exact bundled script',()=>{
  const html=readFileSync('dist/Shotloom.html','utf8'),js=html.match(/<script>([\s\S]+)<\/script>/)[1];
  assert.ok(html.includes("script-src 'sha256-"+createHash('sha256').update(js).digest('base64')+"'"));
  assert.ok(html.includes("connect-src 'none'"));assert.doesNotMatch(html,/<script src|<link /);
});
