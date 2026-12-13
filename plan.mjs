// Node-only handoff for writers. Source files are never opened from project labels.
import {readFile,stat} from 'node:fs/promises';
import {parse,check,sheet,captions,srt,prompt} from './plan.js';

async function run(){
  const [, ,path,mode='report']=process.argv;
  if(!path||!['report','prompts','srt','captions'].includes(mode))
    throw Error('node plan.mjs <project.json> [report|prompts|srt|captions]');
  if((await stat(path)).size>1048576)throw Error('Project exceeds 1 MB');
  const p=parse(JSON.parse(await readFile(path,'utf8'))),notes=check(p);
  const errors=notes.filter(v=>v.level==='error');
  if(errors.length){
    process.exitCode=2;
    if(mode==='srt'||mode==='captions')throw Error(errors[0].text);
  }
  if(mode==='prompts')console.log(p.shots.map((_,i)=>prompt(p,i)).join('\n\n'));
  else if(mode==='srt')process.stdout.write(srt(p));
  else console.log(JSON.stringify(mode==='captions'?captions(p):sheet(p,notes),null,2));
}
run().catch(error=>{console.error(error.message);process.exitCode=2;});
