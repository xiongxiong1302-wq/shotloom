import * as MP4 from 'mp4-muxer';
import * as WEBM from 'webm-muxer';
import {zipSync,strToU8} from 'fflate';
import {FPS,RATE,check,total,two,position,start,captions,prompt,srt,sheet} from './plan.js';
import {draw} from './art.js';
import {mix} from './sound.js';

const delay=ms=>new Promise(r=>setTimeout(r,ms));
export function ready(el,event,init){
  return new Promise((resolve,reject)=>{
    let timer;
    const clear=()=>{clearTimeout(timer);el.removeEventListener(event,done);el.removeEventListener('error',fail);};
    const done=()=>{clear();resolve();};
    const fail=()=>{clear();reject(Error('无法读取媒体。请检查编码、时长或更换文件。'));};
    el.addEventListener(event,done);el.addEventListener('error',fail);
    timer=setTimeout(fail,12000);try{init();}catch{fail();}
  });
}
export async function seek(pic,time){
  if(!pic?.videoWidth)return;
  const at=Math.max(0,Math.min(time,pic.duration-.001));
  if(!pic.seeking&&Math.abs(pic.currentTime-at)<.0001&&pic.readyState>=2)return;
  await ready(pic,'seeked',()=>{pic.currentTime=at;});
}
export function canvas(w,h=w*16/9){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
async function config(width){
  if(typeof VideoEncoder==='undefined'||typeof AudioEncoder==='undefined')
    throw Error('此浏览器无法离线编码视频。请用新版桌面 Chrome 打开。');
  for(const mp4 of [true,false]){
    const video={codec:mp4?'avc1.420028':'vp09.00.41.08',width,height:width*16/9,
      framerate:FPS,bitrate:width>=720?4_800_000:1_600_000,latencyMode:'realtime'};
    const audio={codec:mp4?'mp4a.40.2':'opus',sampleRate:RATE,numberOfChannels:2,bitrate:144000};
    if(mp4)video.avc={format:'avc'};
    const [v,a]=await Promise.all([VideoEncoder.isConfigSupported(video),AudioEncoder.isConfigSupported(audio)]);
    if(v.supported&&a.supported)return {mp4,video,audio};
  }
  throw Error('浏览器没有可用的 MP4 或 WebM 编码器。请换用新版桌面 Chrome。');
}
export async function movie(p,src,width,progress){
  const blocking=check(p,src).find(n=>n.level!=='warn');
  if(blocking)throw Error('镜头 '+(blocking.i+1)+' · '+blocking.text);
  const {mp4,video,audio}=await config(width);
  const M=mp4?MP4:WEBM,target=new M.ArrayBufferTarget();
  const mux=new M.Muxer({target,video:{codec:mp4?'avc':'V_VP9',width,height:video.height,frameRate:FPS},
    audio:{codec:mp4?'aac':'A_OPUS',sampleRate:RATE,numberOfChannels:2},firstTimestampBehavior:'offset',
    ...(mp4?{fastStart:'in-memory'}:{})});
  let failure;
  const output=fn=>(data,meta)=>{try{fn(data,meta);}catch(e){failure=e;}};
  const ve=new VideoEncoder({output:output((d,m)=>mux.addVideoChunk(d,m)),error:e=>failure=e});
  const ae=new AudioEncoder({output:output((d,m)=>mux.addAudioChunk(d,m)),error:e=>failure=e});
  const c=canvas(width).getContext('2d',{alpha:false}),frames=Math.round(total(p)*FPS);
  try{
    ve.configure(video);ae.configure(audio);
    const pcm=mix(p,src),step=mp4?1024:960;
    const guard=()=>{if(failure)throw failure;};
    let cursor=0;
    for(let f=0;f<frames;f++){
      if(f%4===0){progress(f/frames);await delay(0);}guard();
      while(ve.encodeQueueSize>8||ae.encodeQueueSize>24){guard();await delay(5);}
      const t=f/FPS,{i,local}=position(p,t),pic=src[i]?.picture;
      await seek(pic,p.shots[i].trim+local);draw(c,p,i,local,t,pic);
      const ts=k=>Math.round(1e6*k/FPS);
      const frame=new VideoFrame(c.canvas,{timestamp:ts(f),duration:ts(f+1)-ts(f)});
      try{ve.encode(frame,{keyFrame:f%(FPS*2)===0||local<.00001});}finally{frame.close();}
      while(cursor<Math.round((f+1)*RATE/FPS)){
        const count=Math.min(step,pcm[0].length-cursor),data=new Float32Array(count*2);
        data.set(pcm[0].subarray(cursor,cursor+count));data.set(pcm[1].subarray(cursor,cursor+count),count);
        const sound=new AudioData({format:'f32-planar',numberOfChannels:2,numberOfFrames:count,
          sampleRate:RATE,timestamp:Math.round(cursor*1e6/RATE),data});
        try{ae.encode(sound);}finally{sound.close();}cursor+=count;
      }
    }
    await Promise.all([ve.flush(),ae.flush()]);guard();mux.finalize();progress(1);
    const ext=mp4?'mp4':'webm';
    return {blob:new Blob([target.buffer],{type:'video/'+ext}),ext};
  }finally{if(ve.state!=='closed')ve.close();if(ae.state!=='closed')ae.close();}
}
const bytes=c=>new Promise((res,rej)=>c.toBlob(async b=>b?res(new Uint8Array(await b.arrayBuffer())):rej(Error('抽帧失败')),'image/jpeg',.91));
export async function kit(p,src,progress){
  const notes=check(p,src),files={},json=x=>strToU8(JSON.stringify(x,null,2)+'\n');
  const invalid=notes.some(x=>x.level==='error');
  const meta=sheet(p,notes);
  files['project.json']=json(p);
  files['prompts.txt']=strToU8(p.shots.map((s,i)=>'—— '+two(i+1)+' ——\n'+prompt(p,i)).join('\n\n'));
  if(!invalid){
    files['captions.json']=json(captions(p));
    files['captions.srt']=strToU8(srt(p));
  }
  const rows=p.shots.length,grid=canvas(702,60+rows*411),g=grid.getContext('2d');
  g.fillStyle='#122424';g.fillRect(0,0,grid.width,grid.height);
  g.fillStyle='#caebc2';g.font='bold 20px system-ui';
  g.fillText('SHOTLOOM    /    IN      ·      MID      ·      OUT',20,36);
  const temp=canvas(720).getContext('2d',{alpha:false});
  for(let i=0;i<rows;i++){
    const s=p.shots[i],y=60+i*411,source=src[i],id=two(i+1);
    g.fillStyle='#f8f7f1';g.font='bold 16px system-ui';g.fillText(id+'   '+s.name+'    /    '+s.seconds+' s',20,y+16,654);
    const incomplete=s.art===3&&(!source?.picture||source.seconds!=null&&source.seconds+.002<s.trim+s.seconds);
    meta.shots[i].samples=incomplete?'unavailable':'captured';
    if(incomplete){g.fillStyle='#fbba83';g.fillText('等待完整素材  /  No usable footage',20,y+110);continue;}
    for(const [j,local] of [0,s.seconds/2,s.seconds-1/FPS].entries()){
      progress((i*3+j)/(rows*3));
      await seek(source?.picture,s.trim+local);
      draw(temp,p,i,local,start(p,i)+local,source?.picture,false);
      files['frames/'+id+'-'+['in','mid','out'][j]+'.jpg']=await bytes(temp.canvas);
      draw(temp,p,i,local,start(p,i)+local,source?.picture);
      g.drawImage(temp.canvas,20+j*224,y+28,207,368);
    }
  }
  files['review.jpg']=await bytes(grid);files['manifest.json']=json(meta);
  files['README.txt']=strToU8('将 project.json 导入镜拍以继续编辑，重新选择原始素材和配音。\n'+
    'review.jpg 展示每镜首、中、尾三帧。frames 中的无字幕画面可用作参考图。\n'+
    '请人工检查角色外观、对白节奏与画面连续性。清单状态由剪辑者填写。\n'+
    (invalid?'检测到台词时间错误，本次未导出字幕。请修改后重新打包。\n':'')+
    'Includes filenames and frame images. Review before sharing. Source media and voice recordings are not embedded.\n');
  progress(1);
  return new Blob([zipSync(files,{level:0})],{type:'application/zip'});
}
