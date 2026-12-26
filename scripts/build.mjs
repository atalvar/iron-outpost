import {readFile,mkdir,rm,writeFile,copyFile} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
const assets={};for(const f of ['index.html','style.css','sectors.js','game.js','look.js','music.js','records.js','ui.js','online.js'])assets['/'+f]=await readFile('public/'+f,'utf8');assets['/']=assets['/index.html'];
const worker=await readFile('worker/index.js','utf8');await writeFile('dist/server/index.js','const ASSETS='+JSON.stringify(assets)+';\n'+worker);try{await copyFile('.openai/hosting.json','dist/.openai/hosting.json')}catch(e){if(e.code!=='ENOENT')throw e}
const module=await import(new URL('../dist/server/index.js',import.meta.url));if(typeof module.default.fetch!=='function')throw new Error('Missing fetch handler');console.log('Built Worker with embedded game assets');
