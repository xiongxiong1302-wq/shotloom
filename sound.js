import {RATE, start, total} from './plan.js';

const tau=2*Math.PI;
const limit=x=>Math.max(0,Math.min(x,1));

// A small bell and felt-key score, synthesized at the project clock.
function note(dest, at, key, length, level, bell=false, pan=0){
  const first=Math.round(at*RATE),n=Math.min(Math.round(length*RATE),dest[0].length-first);
  const w=tau*440*2**((key-69)/12)/RATE;
  for(let j=0;j<n;j++){
    const t=j/RATE, env=limit(t*115)*Math.exp(-t*(bell?2.6:3.3))*limit((length-t)*12);
    const a=w*j;
    const wave=Math.sin(a)+.26*Math.sin(2.005*a)+.1*Math.sin((bell?4.21:3)*a);
    const v=wave*env*level;
    dest[0][first+j]+=v*(1-pan); dest[1][first+j]+=v*(1+pan);
  }
}
function score(dest,seconds){
  const chords=[[50,57,62,66],[47,54,59,62],[43,50,55,59],[45,52,57,62],
    [42,49,54,57],[43,50,55,59],[45,52,57,61],[38,45,50,54]];
  const melody=[74,0,78,81,0,78,76,0,74,0,71,0,69,74,78,0,76,78,81,0,83,0,81,0,
    86,0,81,83,0,78,76,0,74,0,71,73,74,0,0,0];
  for(let i=0;i<seconds*2;i++){
    const at=i/2,c=chords[Math.floor(i/4)%8],m=melody[i%melody.length];
    note(dest,at,c[i%4],2.4,.115,false,(i%3-1)*.24);
    if(i%4===0)note(dest,at,c[0]-12,2.2,.09);
    if(m)note(dest,at+.036,m,1.92,.091,true,.18);
  }
}
function blend(dest,buffer,at,span,offset,gain){
  if(!buffer||!gain)return;
  const first=Math.round(at*RATE),begin=Math.round(offset*RATE);
  const n=Math.min(Math.round(span*RATE),buffer.length-begin,dest[0].length-first);
  for(let ch=0;ch<2;ch++){
    const src=buffer.getChannelData(Math.min(ch,buffer.numberOfChannels-1)),output=dest[ch];
    for(let j=0;j<n;j++)output[first+j]+=src[begin+j]*gain*limit(Math.min(j,n-j)/240);
  }
}
export function mix(p,sources){
  const duration=total(p),n=Math.round(RATE*duration);
  const d=[new Float32Array(n),new Float32Array(n)];
  if(p.music){
    score(d,duration);
    p.shots.forEach((s,i)=>{
      if(s.art===1||s.art===2)[74,78,81,86,90].forEach((k,j)=>{
        note(d,start(p,i)+s.seconds*(s.art===1?.47+.084*j:.05+.045*j),k,1.1,.055,true,(j-2)*.22);
      });
    });
    for(const c of d)for(let j=0;j<n;j++)c[j]*=limit((n-j)/(RATE*.96))*limit(j/900);
  }
  p.shots.forEach((s,i)=>{
    const m=sources[i]||{},at=start(p,i);
    if(m.voice||s.original){
      const first=Math.round(at*RATE),end=Math.round((at+s.seconds)*RATE);
      for(const c of d)for(let j=first;j<end;j++)c[j]*=1-.62*limit(Math.min(j-first,end-j)/3000);
    }
    if(s.original)blend(d,m.track,at,s.seconds,s.trim,m.voice?.3:.9);
    if(m.voice)blend(d,m.voice,at+s.from,Math.max(0,s.to-s.from),0,.94);
  });
  let peak=0;
  for(const c of d)for(const v of c)peak=Math.max(peak,Math.abs(v));
  if(peak>.94)for(const c of d)for(let j=0;j<n;j++)c[j]*=.94/peak;
  return d;
}
