// All artwork is drawn from geometric paths. No downloaded assets or fonts.
const tau=Math.PI*2, {sin,cos,PI}=Math;
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(x){ x=clamp(x);return x*x*(3-2*x); }
function rand(i){const x=sin(i*124.41+337.4)*12345;return x-Math.floor(x);}
function shape(c,d,fill,stroke,w=1){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p);}
}
function oval(c,x,y,rx,ry,col,angle=0){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fill();
}
function grad(c,y,h,stops){
  const g=c.createLinearGradient(0,y,0,y+h);stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g;
}
function halo(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function glint(c,x,y,r,col){
  c.save();c.translate(x,y);c.scale(r,r);shape(c,'M0 -1 Q.1 -.1 .75 0 Q.1 .1 0 1 Q-.1 .12 -.75 0 Q-.1 -.1 0 -1',col);c.restore();
}
function moon(c,x,y,r,t,light){
  c.save();c.translate(x,y);c.scale(r/38,r/38);
  halo(c,0,0,115,light>.2?'#ffe79438':'#f1e3cb12');
  oval(c,0,0,38,38,grad(c,-35,72,['#a1b1ce','#605b91']));
  oval(c,-21,-16,7,5,'#786f992e',-.45);oval(c,15,19,6,4,'#796d9c35');
  c.save();c.globalAlpha=light;halo(c,0,0,102,'#ffcf60c0');
  oval(c,0,0,38,38,grad(c,-38,76,['#fffdd7','#ffdf8a']));c.restore();
  shape(c,'M-37 3 A37 37 0 0 1 34 -14',null,'#ffefbd',1.6);
  oval(c,-22,7,6,3,'#ea8a7580');oval(c,20,7,6,3,'#ea8a7580');
  for(const px of [-14,11]){
    if(light>.42&&sin(t*3.2)<.91)oval(c,px,-2,2,3,'#4c3d54');
    else {c.save();c.translate(px,0);shape(c,'M-4 -3 Q0 2 4 -3',null,'#3f3956',1.7);c.restore();}
  }
  oval(c,-16,6,1,1,'#b4715b');oval(c,-12,8,1,1,'#b4715b');
  shape(c,light>.5?'M-7 7 Q-2 14 4 7':'M-5 8 Q-2 10 1 8',null,'#573a4b',1.6);c.restore();
}
function fir(c,x,y,h,col){
  c.save();c.translate(x,y);c.scale(h/60,h/60);
  shape(c,'M0 -60 L-8 -39 L-4 -41 L-13 -25 L-7 -27 L-18 -9 L-10 -12 L-17 -3 L-2 -5 L-2 2 L2 2 L2 -5 L16 -4 L11 -11 L19 -7 L7 -28 L13 -25 L4 -42 L8 -40 Z',col);c.restore();
}
function valley(c,t,phase,u){
  const finale=phase===2?ease(u*3):0;
  const drift=phase===1?u*24:sin(t*.28)*7;
  c.fillStyle=grad(c,0,425,['#10163f','#243579','#6865ab','#e08e99','#ffcca2']);c.fillRect(-75,-30,520,665);
  halo(c,280,302,205,'#ffb87760');
  for(let i=0;i<124;i++){
    const x=rand(i+11)*450-40-drift*.25,y=rand(i+92)*327+3;
    const k=rand(i+806),f=sin(t*2.8+i*.36)*.32+.67;
    c.globalAlpha=f*(i<53?.83:finale);
    if(i%5===0)glint(c,x,y,1.2+3.6*k,'#ffedb0');
    else oval(c,x,y,.35+k*.6,.35+k*.6,'#fff4cc');
  }c.globalAlpha=1;
  for(let i=0;i<7;i++){
    const x=((rand(i+486)*560+t*2.7)%560)-126-drift*.55, y=104+i*33;
    c.save();c.translate(x,y);c.scale(.7+.25*sin(i),.48);
    shape(c,'M-84 0 Q-68 -5 -44 -5 Q-26 -31 -2 -18 Q11 -17 21 -7 Q42 -9 54 -4 L91 0 Q22 7 -84 0','#ffdab028');c.restore();
  }
  const mx=242-drift*.32,my=143+sin(t*.8)*3;
  moon(c,mx,my,phase===1?34:40,t,phase===0?.16*(1-u):phase===1?ease((u-.83)/.17):1);
  for(let j=0;j<3;j++){
    c.save();c.translate(-drift*(.24+j*.19),0);
    const y=341+j*32;
    c.fillStyle=['#77669b','#504e86','#343969'][j];c.beginPath();c.moveTo(-86,490);
    for(let i=-2;i<=8;i++){
      const x=i*70,H=y-20+sin(i*4.5+j)*24;
      c.quadraticCurveTo(x-20,H-43,x+22,H);
    }c.lineTo(550,492);c.fill();c.restore();
  }
  for(let i=0;i<18;i++){
    const x=i*24-20-drift, y=401-rand(42+i)*18;
    const lit=sin(i*38)>.35;
    c.fillStyle=lit?'#70486a':'#40446c';c.fillRect(x-8,y,18,28);
    shape(c,'M'+(x-11)+' '+y+'l12 -10 l12 10Z','#302950');
    c.fillStyle='#ffd185';c.fillRect(x-4,y+4,3.3,4);if(lit)c.fillRect(x+2,y+4,3,4);
    if(i%2===0)fir(c,x+11,412,29+rand(i)*34,'#262e57');
  }
  c.fillStyle=grad(c,408,116,['#383e75','#7b6ca0','#393767']);c.fillRect(-80,408,540,240);
  for(let i=0;i<110;i++){
    const x=rand(i+1801)*452-43, y=410+rand(i+201)*97;
    c.fillStyle=(Math.abs(x-mx)<32||i%11===1)?'#ffca8880':'#b8c5ff4a';
    c.fillRect(x+sin(i+t*1.7)*3,y,3+rand(i)*13,rand(i+10)*1.15+.3);
  }
  shape(c,'M-80 391 Q12 396 50 433 Q123 472 248 451 Q319 455 440 400 V720 H-80Z','#173656');
  for(let i=0;i<12;i++){
    const x=i<6?i*15-35:315+(i-6)*15;
    fir(c,x-drift*.75,461,39+rand(i+11)*93,'#182c4e');
  }
  shape(c,'M-80 488 Q75 416 238 473 T450 440 V720 H-80Z',grad(c,451,170,['#19535b','#0e2840','#0e1832']));
  for(let i=0;i<88;i++){
    const x=rand(i+80)*433-35-drift*.52, y=500+rand(i+710)*120,s=rand(i+391);
    oval(c,x,y,1+s,5+s*8,i%2?'#2f797783':'#387e7770',.28+sin(t*1.8+i)*.18);
    if(i%6===0)oval(c,x+1,y-8,2.2,2,'#ffc874be');
  }
  return [mx,my];
}
function fox(c,x,y,scale,t,phase,u){
  c.save();c.translate(x,y);c.scale(scale,scale);
  const breathe=sin(t*3)*1.55, raise=phase===1?sin(PI*ease(u*2.8)):0;
  oval(c,-9,1,66,9,'#081c38b0');
  c.save();c.translate(-20,-26);c.rotate(sin(t*2.6)*.09);
  shape(c,'M5 4 C-32 26 -76 26 -83 -37 C-63 -18 -45 -45 -19 -18 Q-5 -10 5 4',grad(c,-33,54,['#ffb054','#d85a34','#a43b35']));
  shape(c,'M-83 -37 Q-69 -28 -48 -31 L-55 -22 L-42 -23 L-53 -13 L-45 -12 L-67 4 Q-82 -10 -83 -37','#ffebcb');c.restore();
  for(const i of [-1,1]){
    oval(c,i*16,-13,10,15,'#ad482f');oval(c,i*16+3,-5,12,6,'#462637');
  }
  c.translate(0,breathe);
  shape(c,'M-28 -17 Q-36 -56 -13 -75 L15 -75 Q32 -50 26 -16 Q2 -6 -28 -17',grad(c,-77,67,['#ffad44','#ea6c26']));
  oval(c,9,-42,16,22,'#fff0c6');
  shape(c,'M-24 -68 L22 -25',null,'#753c30',5);
  shape(c,'M-6 -60 Q-43 -51 -41 -17',null,'#753c30',5);
  shape(c,'M-45 -44 L-8 -40 L-10 -17 Q-27 -11 -47 -19Z','#99462b','#693431',1.5);
  shape(c,'M-45 -44 L-8 -40 L-11 -30 Q-22 -26 -46 -35Z','#cd7435');
  oval(c,-27,-31,2.2,2.2,'#fbd475');
  c.save();c.translate(-23,-68);c.rotate(.16*sin(t*3));
  shape(c,'M2 -3 Q-20 -17 -38 -10 Q-49 -5 -64 -12 L-59 0 L-65 4 Q-52 12 -33 6 Q-16 1 2 11','#13aa9f');
  shape(c,'M-51 -7 L-51 6 M-46 -7 L-46 6',null,'#ffd584',2);c.restore();
  c.save();c.translate(15,-50);c.rotate(-.38-raise*.74);
  oval(c,11,-1,17,8,'#e97436');oval(c,24,-1,8,7,'#693538');c.restore();
  c.save();c.translate(1,-96);c.rotate(-.09+sin(t*1.65)*.04-.09*raise);
  for(const i of [-1,1]){
    c.save();c.scale(i,1);c.rotate(.016*sin(t*3+i));
    shape(c,'M9 -26 Q31 -58 42 -58 Q49 -29 38 -4Z','#ef702e','#a94934',1.4);
    shape(c,'M22 -28 L39 -49 Q41 -30 35 -18Z','#85383b');
    shape(c,'M28 -46 Q37 -57 42 -58 Q45 -49 44 -39 Q37 -46 28 -46','#5c313a');c.restore();
  }
  shape(c,'M-40 -7 C-38 -49 34 -51 41 -10 L50 4 L40 6 L45 14 Q15 43 -26 29 L-46 14 L-41 8 L-49 7Z',grad(c,-38,72,['#ffae48','#f47729','#dd522a']));
  shape(c,'M-45 5 C-32 -2 -12 -3 6 12 Q19 -2 47 1 L41 6 L46 12 Q20 38 -18 31 L-45 14 L-39 9Z','#fff1cf');
  shape(c,'M-33 -20 Q-14 -41 10 -37 L4 -32 Q-16 -33 -33 -20','#ffc565');
  const blink=(t+1.1)%3.6<.14||phase===2&&u>.47;
  for(const k of [-1,1]){
    c.save();c.translate(7+k*20,-5);
    if(blink)shape(c,'M-5 1 Q0 -5 5 1',null,'#392136',2.6);
    else{oval(c,1,-1,4.4,6.1,'#301e35');oval(c,2,-3,1.8,2,'#fffdf2');}
    oval(c,1,12,7,3.5,'#fa9274');c.restore();
  }
  shape(c,'M3 7 Q8 4 13 7 Q9 14 3 7','#372536');
  shape(c,phase===2?'M3 15 Q9 23 14 14':'M5 15 Q7 17 10 14',null,'#82393a',1.5);
  c.restore();
  shape(c,'M-32 -72 Q-7 -60 26 -68 L26 -57 Q-5 -49 -31 -60Z','#13988c');
  shape(c,'M-29 -68 Q-8 -59 24 -65',null,'#4ac9ac',2);
  oval(c,-10,-42,8,15,'#ef8035',-.91);oval(c,-1,-37,8,6,'#6c3435',.25);c.restore();
}
function letter(c,x,y,k,angle,t){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
  halo(c,0,0,66,'#ffd14790');
  c.fillStyle='#ffdeb0';c.fillRect(-22,-14,44,28);
  shape(c,'M-22 14 L0 -2 L22 14Z','#fff0c8');shape(c,'M-22 -14 L0 4 L22 -14Z','#fff7dc','#e2a45c',1);
  oval(c,0,2,5,5,'#df5b32');glint(c,0,2,3,'#fff6a0');
  glint(c,19,-13,4+sin(t*4),'#fff8ab');c.restore();
}
export function drawStory(c,s,local,t){
  const phase=s.art,u=local/s.seconds;
  c.save();c.lineCap='round';c.lineJoin='round';
  const z=[1+.085*ease(u),1.045,1+.13*(1-ease(u)),1][s.view];
  c.translate(180+(s.view===1?14-28*ease(u):0),325);c.scale(z,z);c.translate(-180,-325);
  const [mx,my]=valley(c,t,phase,u);
  const x=[143,109,131][phase],y=[491,484,482][phase],k=[1.32,1.03,.97][phase];
  fox(c,x,y,k,t,phase,u);
  if(phase===0)letter(c,x+22,y-52+sin(t*3)*2,1.07,-.17,t);
  if(phase===1){
    const path=q=>[x+22+(mx-x-22)*q+sin(q*tau)*54,y-44+(my-y+44)*q-sin(q*PI)*34];
    const progress=ease((u-.05)/.88);
    for(let i=0;i<36;i++){
      const f=i/36,q=progress-f*.39;if(q<=0)continue;
      const [ax,ay]=path(q);c.globalAlpha=(1-f)*.85;
      glint(c,ax+sin(i*6+t)*9,ay+cos(i*3.4)*12,(1-f)*4+.5,'#ffdd70');
    }c.globalAlpha=1;
    const [lx,ly]=path(progress);
    if(progress<1)letter(c,lx,ly,(1+sin(progress*PI)*.35)*(1-ease((progress-.89)/.11)),-.18+.35*sin(progress*9),t);
  }
  if(phase===2){
    for(let i=0;i<24;i++){
      const q=(u-rand(i+170)*.64)*1.62;if(q<0||q>1)continue;
      const a=rand(i+32)*430-30+q*65,b=20+q*(210+rand(i)*182);
      c.globalAlpha=sin(q*PI);shape(c,'M'+(a-12)+' '+(b-42)+' l12 42',null,'#ffe79280',1.2);
      halo(c,a,b,20,'#ffd1668a');glint(c,a,b,4+rand(i)*4,'#ffe89d');
    }c.globalAlpha=1;
  }
  for(let i=0;i<19;i++){
    const a=rand(i+103)*400-22+sin(t*.9+i)*14,b=500-rand(i+6)*177+sin(t*1.35+2*i)*10;
    c.globalAlpha=.6+sin(t*3+i)*.35;halo(c,a,b,9,'#fff57276');oval(c,a,b,1.25,1.35,'#ffe983');
  }
  c.restore();
}
export function wrap(c,text,width){
  const lines=[];let row='';
  for(const ch of text){if(row&&c.measureText(row+ch).width>width){lines.push(row);row='';}row+=ch;}
  if(row)lines.push(row);return lines;
}
export function draw(c,p,i,local,t,picture,showText=true){
  const s=p.shots[i];c.save();c.setTransform(c.canvas.width/360,0,0,c.canvas.height/640,0,0);
  c.fillStyle='#101729';c.fillRect(0,0,360,640);
  c.textAlign='center';c.textBaseline='middle';
  if(s.art!==3)drawStory(c,s,local,t);
  else if(picture){
    const w=picture.videoWidth||picture.naturalWidth,h=picture.videoHeight||picture.naturalHeight;
    const u=ease(local/s.seconds),move=!picture.videoWidth&&s.framing==='cover';
    const z=(s.framing==='cover'?Math.max:Math.min)(360/w,640/h)*(move?[1+.1*u,1.14,1.1-.1*u,1][s.view]:1);
    c.drawImage(picture,180-w*z/2+(move&&s.view===1?20-40*u:0),320-h*z/2,w*z,h*z);
  }else{
    c.fillStyle='#d5dbd9';c.font='bold 17px sans-serif';c.fillText('镜头 '+(i+1)+' · 等待画面素材',180,319);
  }
  if(showText&&p.captions&&s.line.trim()&&local>=s.from-1e-6&&local<s.to-1e-6){
    const rise=ease((local-s.from)*5),opacity=Math.min(rise,ease((s.to-local)*7));
    c.globalAlpha=opacity;
    let lines,size=20;
    do{c.font='700 '+size+'px system-ui, sans-serif';lines=wrap(c,s.line.trim(),314);if(lines.length<=3||size<=14)break;size-=1;}while(true);
    const lift=6*(1-rise),height=size*1.4;
    c.fillStyle=grad(c,455-(lines.length-1)*height,166+(lines.length-1)*height,['#06101d00','#07152791','#07152750']);c.fillRect(0,440-(lines.length-1)*height,360,212+(lines.length-1)*height);
    c.shadowColor='#081325';c.shadowBlur=5;c.shadowOffsetY=2;
    lines.forEach((line,j)=>{c.fillStyle='#fff6dc';c.fillText(line,180,538+lift+(j-lines.length+1)*height);});
  }
  c.restore();
}
