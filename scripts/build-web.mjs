import { cp, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
const root=process.cwd(),out=resolve(root,'www');
await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
const files=['index.html','coach-engine.js','exercise-media.js','sw.js','manifest.webmanifest'];
for(const file of files) await cp(resolve(root,file),resolve(out,file));
for(const dir of ['icons']) await cp(resolve(root,dir),resolve(out,dir),{recursive:true});
console.log('Android web bundle staged:',files.length,'files + icons');
