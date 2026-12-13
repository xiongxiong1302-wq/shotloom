// Times are stored in seconds to tenths. Every editor tick is exactly 3 video frames.
export const FPS = 30, RATE = 48000;
export const views = ['缓推近景','向右横移','拉远全景','固定机位'];
export const backgrounds = ['故事开场','信件起飞','星空回信','自选素材'];
export const stage = ['待制作','待复核','已确认','需返工'];
export const two = n => String(n).padStart(2,'0');
export const tick = t => Math.round(t * 10) / 10;
export const total = p => tick(p.shots.reduce((t,s) => t + s.seconds,0));
export const start = (p,i) => total({shots:p.shots.slice(0,i)});
export const position = (p,t) => {
  let i = 0;
  while (i + 1 < p.shots.length && start(p,i+1) <= t) ++i;
  return {i,local: Math.max(0, Math.min(p.shots[i].seconds,t-start(p,i)))};
};
export function blankShot() {
  return {name:'新镜头', seconds:5, art:3, view:3, expression:'', action:'', place:'',
    sound:'', line:'', speaker:'旁白', from:0.5, to:4.5, state:0, trim:0, framing:'cover',
    media:'', voice:'', original:false};
}
export const newPlan = () => ({format:'shotloom/1',title:'未命名短片', cast:'', style:'',
  music:true, captions:true, shots:[blankShot()]});
export function demo(){
  const shot = (art,name,expression,action,line,sound) => ({
    ...blankShot(), art, name, expression, action, line, sound, view:art,
    seconds:6, from:0.8,to:5.4,state:1,place:'傍晚的山间湖畔，远处有灯火，近处是长着小花的山坡'
  });
  return {...newPlan(),title:'月亮收件处',
    cast:'小栗，一只橘红色小狐狸，奶白色脸颊和尾尖，系蓝绿色长围巾，背一只棕色邮差包。月亮是淡黄色圆脸，左眼下有两颗雀斑。',
    style:'竖屏绘本，靛蓝夜空，金色微光。角色造型和服饰保持一致。画面内不生成文字。',
    shots:[
      shot(0,'熄灯了','担心地抬头','小栗抱紧信封，发现天上那轮月亮暗了下去。','今晚，月亮忘了开灯。','晚风、稀疏的琴音'),
      shot(1,'特快专递','鼓起勇气','小栗把一封装着萤火虫的信送上夜空。信封拖着金光飞向月亮。','我寄去了一只萤火虫。','上行的拨弦和轻柔的铃声'),
      shot(2,'收到回信','眯起眼笑','月亮睁开眼，星星一颗颗亮起。小栗在山坡上抬头看星雨。','它回了我一整片星空。','星雨的碎铃声，尾音慢慢淡出')
    ]};
}
function string(value,len=360){
  if(typeof value!=='string'||value.length>len||/[\x00-\x08\x0b\x0c\x0e-\x1f]/u.test(value))
    throw Error('项目文字格式不正确或过长');
  return value.replace(/[\n\r]+/g,' ');
}
function num(x,low,high,tenth=false){
  if(!Number.isFinite(x)||x<low||x>high||(tenth?tick(x)!==x:!Number.isInteger(x)))
    throw Error('项目中的时间或选项超出范围');
  return x;
}
function bool(x){ if(typeof x!=='boolean')throw Error('开关值无效');return x; }
// Explicitly copy the schema. File labels never become paths, URLs, selectors or markup.
export function parse(obj){
  if(obj?.format!=='shotloom/1'||!Array.isArray(obj.shots)||!obj.shots.length||obj.shots.length>12)
    throw Error('请打开镜拍项目 JSON 文件（1 至 12 镜）');
  const shots=obj.shots.map(s=>{
    if(!s||typeof s!=='object'||!['cover','contain'].includes(s.framing))throw Error('镜头参数无效');
    return { name:string(s.name,36),seconds:num(s.seconds,1,10,true),art:num(s.art,0,3),
      view:num(s.view,0,3),expression:string(s.expression),action:string(s.action),
      place:string(s.place),sound:string(s.sound),line:string(s.line,80),speaker:string(s.speaker,48),
      from:num(s.from,0,10,true),to:num(s.to,0,10,true),state:num(s.state,0,3),
      trim:num(s.trim,0,3600,true),framing:s.framing,media:string(s.media,512),voice:string(s.voice,512),
      original:bool(s.original)};
  });
  return {format:obj.format,title:string(obj.title,60),style:string(obj.style,640),
    cast:string(obj.cast,640),captions:bool(obj.captions),music:bool(obj.music),shots};
}
export function check(p,sources=[]){
  const notes=[],seen=new Map();
  function add(i,text,level='warn'){notes.push({i,text,level});}
  if(!p.cast.trim())add(-1,'尚未填写固定角色或主体。');
  p.shots.forEach((s,i)=>{
    const m=sources[i]||{};
    if(s.state===3)add(i,'此镜标记为需返工。','hold');
    if(!s.action.trim())add(i,'补充动作后才能写出完整提示词。');
    if(!s.expression.trim())add(i,'补充情绪或表情，便于逐镜复核。');
    if(s.art===3&&!m.picture)add(i,s.media?'重新选择画面素材 '+s.media:'请选择图片或视频。','hold');
    if(s.voice&&!m.voice)add(i,'重新选择配音 '+s.voice,'hold');
    if(m.seconds!=null&&s.seconds+s.trim>m.seconds+0.002)add(i,'素材时长不足，请缩短镜头或前移入点。','hold');
    if(s.original&&!m.track)add(i,'原声不可用。请关闭保留原声或更换素材。','hold');
    if(s.line.trim()||s.voice){
      if(s.to<=s.from||s.to>s.seconds)add(i,'台词须在镜头内结束，且结束时间须晚于开始时间。','error');
      else if(Array.from(s.line.trim()).length>(s.to-s.from)*7)add(i,'台词偏密，建议每秒不超过 7 个字。');
      if(m.voice&&m.voice.duration>s.to-s.from+.001)add(i,'配音超出了台词窗口，调整起止时间后重试。','hold');
    }
    const key=[s.view,s.expression.trim(),s.action.trim()].join('|');
    if(s.action.trim()&&seen.has(key))add(i,'运镜、表情、动作都与第 '+(seen.get(key)+1)+' 镜相同。');
    seen.set(key,i);
  });
  return notes;
}
export function captions(p){
  const out=[];
  p.shots.forEach((s,i)=>{
    if(!s.line.trim())return;
    const startMs=Math.round((start(p,i)+s.from)*1000),endMs=Math.round((start(p,i)+s.to)*1000);
    if(startMs>=endMs||endMs>Math.round(start(p,i+1)*1000))throw Error('请先修正第 '+(i+1)+' 镜的台词时间');
    out.push({text:s.line.trim(),startMs,endMs,timestampMs:null,confidence:null});
  });
  return out;
}
export function stamp(ms){
  return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60]
    .map(two).join(':')+','+String(ms%1000).padStart(3,'0');
}
export function srt(p){return captions(p).map((c,i)=>[i+1,stamp(c.startMs)+' --> '+stamp(c.endMs),c.text,''].join('\n')).join('\n');}
export function prompt(p,i){
  const s=p.shots[i],spoken=s.line.trim()||s.voice;
  return [
    '01  竖屏 9∶16，'+s.seconds+' 秒。'+(s.name||'未命名')+'。'+p.style,
    '02  固定主体　'+(p.cast||'待填写')+' '+(s.expression||''),
    '03  环境　'+(s.place||'待填写')+(i?'。衔接前一镜结尾「'+p.shots[i-1].action+'」':''),
    '04  动作　0–'+s.seconds+' 秒，'+(s.action||'待填写'),
    '05  摄影　'+views[s.view]+'。保持空间方向和光源连贯，避免突变。',
    '06  声音　'+(s.sound||'环境声')+(spoken?'。'+s.from+'–'+s.to+' 秒，'+(s.speaker||'旁白')+'「'+(s.line||'使用配音文件')+'」'+
      (s.speaker&&s.speaker!=='旁白'?' 说话时让该角色的嘴部清晰可见，其余角色保持安静。':' 旁白无需角色开口。'):'。无对白。')
  ].join('\n');
}
export function sheet(p,notes){
  return {title:p.title,duration:total(p),fps:FPS,frameCount:Math.round(total(p)*FPS),
    statuses:stage.map((label,i)=>({label,count:p.shots.filter(s=>s.state===i).length})),
    shots:p.shots.map((s,i)=>({number:i+1,title:s.name,at:start(p,i),duration:s.seconds,
      source:s.art===3?s.media:backgrounds[s.art],narration:s.voice,camera:views[s.view],
      expression:s.expression,action:s.action,review:stage[s.state],trim:s.trim})),notes};
}
