import {readFile} from 'node:fs/promises';
export async function applyMedia(db){
 if(await db.one('SELECT version FROM migrations WHERE version=4'))return;
 const m=JSON.parse(await readFile(new URL('../data/store-media.json',import.meta.url),'utf8'));
 // Bound SQL size and round trips. Custom merchant uploads are never replaced.
 const products=Object.entries(m.products);
 for(let i=0;i<products.length;i+=75){
  const chunk=products.slice(i,i+75);
  const values=chunk.map(()=>'(CAST(? AS TEXT),CAST(? AS TEXT),CAST(? AS TEXT))').join(',');
  await db.query('WITH pics(slug,img,previous) AS (VALUES '+values+') UPDATE products SET image=(SELECT img FROM pics WHERE pics.slug=products.slug) WHERE slug IN (SELECT slug FROM pics) AND (TRIM(image) IN (\'\',\'/placeholder.svg\') OR image=(SELECT previous FROM pics WHERE pics.slug=products.slug))',chunk.flatMap(([slug,p])=>[slug,p.image,p.previous]));
 }
 for(const kind of ['brands','categories']){
 const terms=Object.values(m.taxonomy).filter(t=>t.kind===kind);if(!terms.length)continue;
 await db.query('WITH pics(slug,img) AS (VALUES '+terms.map(()=>'(CAST(? AS TEXT),CAST(? AS TEXT))').join(',')+') UPDATE taxonomy SET image=(SELECT img FROM pics WHERE pics.slug=taxonomy.slug) WHERE kind=? AND slug IN (SELECT slug FROM pics) AND (TRIM(image) IN (\'\',\'/placeholder.svg\') OR image LIKE \'/media/catalogue/%\')',[...terms.flatMap(x=>[x.slug,x.path]),kind]);
 }
 await db.query('INSERT INTO migrations(version,applied_at) VALUES(4,?)',[Date.now()]);
}
