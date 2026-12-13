import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const read=f=>readFile(f,'utf8');
const license=await read('LICENSE')+'\n'+await read('THIRD_PARTY_NOTICES.txt');
const bundle=await build({
  entryPoints:['app.js'],bundle:true,platform:'browser',format:'iife',target:'es2022',
  minify:true,legalComments:'none',write:false,define:{__LICENSE__:JSON.stringify(license)}
});
const js=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const hash=createHash('sha256').update(js).digest('base64');
const css=await read('style.css');
const html=(await read('index.html')).replace('__CSS__',()=>css).replace('__HASH__',()=>hash).replace('__JS__',()=>js);
await mkdir('dist',{recursive:true});
await writeFile('dist/Shotloom.html',html);
console.log('Built dist/Shotloom.html');
