import sharp from 'sharp';
import {readFile} from 'node:fs/promises';
let stamp;
async function insignia(){if(!stamp){const b=await readFile(new URL('../public/media/identity/crest.webp',import.meta.url));const {data,info}=await sharp(b).resize(78,78,{fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let p=3;p<data.length;p+=4)data[p]=Math.round(data[p]*.78);stamp=await sharp(data,{raw:info}).png().toBuffer()}return stamp}
// Remove only near-white areas connected to an edge; retain white labels inside the bottle.
export async function productImage(input){
 const {data,info}=await sharp(input,{limitInputPixels:40000000}).rotate().resize(700,700,{fit:'inside',withoutEnlargement:true}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const {width:w,height:h}=info,n=w*h,seen=new Uint8Array(n),q=new Int32Array(n);let tail=0,head=0;
 const corners=[0,w-1,n-w,n-1].map(i=>[data[4*i],data[4*i+1],data[4*i+2],data[4*i+3]]);
 const base=corners[0],flat=base[3]>245 && corners.every(c=>c[3]>245&&[0,1,2].every(j=>Math.abs(c[j]-base[j])<=9));
 function visit(i){if(seen[i])return;seen[i]=1;const k=4*i;const lo=Math.min(data[k],data[k+1],data[k+2]),hi=Math.max(data[k],data[k+1],data[k+2]);if(data[k+3]<8||(lo>=232&&hi-lo<20)||(flat&&Math.abs(data[k]-base[0])<13&&Math.abs(data[k+1]-base[1])<13&&Math.abs(data[k+2]-base[2])<13)){q[tail++]=i;data[k+3]=0}}
 for(let x=0;x<w;x++){visit(x);visit(n-w+x)}for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
 while(head<tail){let i=q[head++];if(i%w)visit(i-1);if(i%w<w-1)visit(i+1);if(i>=w)visit(i-w);if(i+w<n)visit(i+w)}
 const bottle=await sharp(data,{raw:{width:w,height:h,channels:4}}).trim({threshold:4}).resize(600,620,{fit:'inside'}).png().toBuffer();
 return sharp({create:{width:680,height:680,channels:4,background:'#00000000'}}).composite([{input:bottle,gravity:'center'},{input:await insignia(),left:584,top:585}]).webp({quality:86}).toBuffer();
}
