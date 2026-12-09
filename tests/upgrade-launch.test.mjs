import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {openDatabase} from '../server/db.mjs';
import {migrate} from '../server/setup.mjs';
test('an installed version 2 store upgrades in place, retaining custom media, passwords, stock and sales',async()=>{
 const folder=await fs.mkdtemp(join(tmpdir(),'lp-existing-')),db=await openDatabase({url:'',path:join(folder,'old.db')});
 const prev=process.env.OWNER_EMAIL;process.env.OWNER_EMAIL='founder@test.invalid';
 try{
   for(const sql of (await fs.readFile(new URL('../server/schema.sql',import.meta.url),'utf8')).split(';').filter(q=>q.trim()&&!/private_settings|order_claims/.test(q)))await db.query(sql);
   await db.query('INSERT INTO migrations(version,applied_at) VALUES(1,1),(2,2)');
   for(const [id,role] of [['founder','owner'],['merchant','owner'],['buyer','customer']])await db.query('INSERT INTO users(id,email,name,password_hash,role,created_at) VALUES(?,?,?,?,?,1)',[id,id+'@test.invalid',id,'existing-hash',role]);
   for(const [slug,img] of [['hennessy-vs-75cl','/placeholder.svg'],['martell-xo','/my-upload.webp']])await db.query("INSERT INTO products(id,sku,slug,name,category,price,stock,image,created_at) VALUES(?,?,?,?,?,2000,4,?,1)",[slug,slug,slug,slug,'Cognac',img]);
   await db.query("INSERT INTO content(id,data,updated_at) VALUES('published',?,1)",[JSON.stringify({logo:'/shop-logo.png',primary:'#215599',tagline:'My store'})]);
   await db.query("INSERT INTO orders(id,ref,token_hash,name,email,phone,address,zone,channel,pricing,subtotal,discount,delivery,total,expires_at,idempotency_key,created_at) VALUES('o','LP-OLD','hash','Buyer','buyer@test.invalid','private','private','Zone','paystack','retail',2000,0,0,2000,100000,'old-key',1)");
   await migrate(db);await migrate(db);
   const founder=await db.one("SELECT * FROM users WHERE id='founder'");assert.equal(founder.role,'developer');assert.equal(founder.password_hash,'existing-hash');
   assert.equal((await db.one("SELECT role FROM users WHERE id='merchant'")).role,'owner');
   assert.equal((await db.one("SELECT sales_archived FROM orders WHERE id='o'")).sales_archived,0);
   assert.equal((await db.one("SELECT image FROM products WHERE slug='martell-xo'")).image,'/my-upload.webp');
   const photo=await db.one("SELECT stock,image FROM products WHERE slug='hennessy-vs-75cl'");assert.equal(photo.stock,4);assert.match(photo.image,/cutouts/);
   assert.equal(JSON.parse((await db.one("SELECT data FROM content WHERE id='published'")).data).logo,'/shop-logo.png');
 }finally{if(prev===undefined)delete process.env.OWNER_EMAIL;else process.env.OWNER_EMAIL=prev;await db.close();await fs.rm(folder,{recursive:true,force:true})}
});
