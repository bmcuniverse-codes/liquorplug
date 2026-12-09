import fs from 'node:fs/promises';
import sharp from 'sharp';
import {dirname} from 'node:path';
import {productImage} from '../server/product-image.mjs';
// Input: JSON array of [approved local source, output WebP path, product|brands|categories].
const jobs=JSON.parse(await fs.readFile(process.argv[2],'utf8'));
let i=0;const errors=[];async function run(){while(i<jobs.length){const [from,to,type]=jobs[i++];try{
 const src=await fs.readFile(from);
 await fs.mkdir(dirname(to),{recursive:true});
 if(type==='product')await fs.writeFile(to,await productImage(src));
 else {let p=sharp(src,{limitInputPixels:50000000}).rotate();if(type==='brands')p=p.trim({threshold:14});await p.resize(660,530,{fit:'inside',withoutEnlargement:true}).webp({quality:85}).toFile(to)}
 }catch(e){errors.push([from,e.message])}}}
await Promise.all(Array.from({length:3},run));if(errors.length){console.error(errors);process.exitCode=1}
