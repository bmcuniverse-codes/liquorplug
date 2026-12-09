import {available,operational} from '../shared/workspaces.mjs';
import {fail,hash,id,token,audit,throttle,same} from './security.mjs';
import {z} from 'zod';
import {publicOrigin} from './config.mjs';
import {enqueue,drainMail} from './mail.mjs';
export async function storePolicy(db){
 const row=await db.one("SELECT data FROM private_settings WHERE id='store-access'");
 return row?JSON.parse(row.data):operational;
}
export async function guard(db,req){
 const path=req.path.split('/').filter(Boolean),resource=path[1],role=req.user?.role;
 if(!['owner','manager','staff','developer'].includes(role))fail(403,'Admin access required.');
 const allowed=available(role,await storePolicy(db));
 const key={summary:'overview',products:'products',orders:'orders',customers:'customers',stock:'inventory',zones:'zones',coupons:'coupons',taxonomy:'taxonomy',team:'team',audit:'audit',system:'system',notifications:'notifications','email-status':'notifications',maintenance:'notifications',import:'import',export:'import',control:'control',content:'content'}[resource];
 let ok=key&&allowed.includes(key);
 if(resource==='upload')ok=['products','taxonomy','content'].some(k=>allowed.includes(k));

 if(!ok)fail(403,'This section is not available for your account.');
 req.adminAccess=true;
}
export function workspaceRoutes(app,db,wrap){
 app.get('/api/admin/stock/items',wrap(async(req,res)=>res.json(await db.all('SELECT id,name,stock,low_stock FROM products WHERE archived=0 ORDER BY name'))));
 app.get('/api/admin/control',wrap(async(req,res)=>res.json({modules:await storePolicy(db),active:(await db.one('SELECT COUNT(*) AS n FROM orders WHERE sales_archived=0')).n})));
 app.put('/api/admin/control',wrap(async(req,res)=>{
 const modules=[...new Set(z.array(z.enum(operational)).min(1).parse(req.body.modules))];
 await db.tx(async()=>{await db.query("INSERT INTO private_settings(id,data) VALUES('store-access',?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",[JSON.stringify(modules)]);await audit(db,req.user,'access.update',modules)});res.json({ok:true});
 }));
 app.post('/api/admin/control/reset-sales',wrap(async(req,res)=>{
 if(req.body.confirm!=='RESET SALES')fail(400,'Type RESET SALES to confirm.');
 const count=await db.tx(async()=>{
 const r=await db.one('SELECT COUNT(*) AS n FROM orders WHERE sales_archived=0');
 if(r.n!==req.body.count)fail(409,'The order count changed. Reload and review it before resetting.');
 const n=(await db.query('UPDATE orders SET sales_archived=1 WHERE sales_archived=0')).changes;
 await audit(db,req.user,'sales.reset',{archived:n});return n;});res.json({archived:count});
 }));
 app.post('/api/account/link-device',wrap(async(req,res)=>{
 if(!req.user)fail(401,'Sign in first.');
 const claims=z.array(z.object({ref:z.string().max(80),token:z.string().length(64)})).max(100).parse(req.body.claims);
 await db.tx(async()=>{for(const c of claims)await db.query('UPDATE orders SET user_id=? WHERE user_id IS NULL AND sales_archived=0 AND ref=? AND email=? AND token_hash=?',[req.user.id,c.ref,req.user.email,hash(c.token)]);});res.json({ok:true});
 }));
 app.post('/api/account/email-link',wrap(async(req,res)=>{
 if(!req.user)fail(401,'Sign in first.');
 if(!process.env.SMTP_HOST||!process.env.SMTP_FROM)fail(503,'Email verification is unavailable. You can still recover an order with its private access key.');
 await throttle(db,'link:'+req.user.id,5,3600000);
 const secret=token();
 await db.tx(async()=>{await db.query('DELETE FROM order_claims WHERE user_id=? OR expires_at<?',[req.user.id,Date.now()]);await db.query('INSERT INTO order_claims(token_hash,user_id,expires_at,cutoff) VALUES(?,?,?,?)',[hash(secret),req.user.id,Date.now()+1800000,Date.now()]);await enqueue(db,req.user.email,'Link your previous Liquor Plug orders',publicOrigin()+'/account#claim='+secret+'\nSign in with this email. This link expires in 30 minutes.');});
 await drainMail(db,{recipient:req.user.email,subject:'Link your previous Liquor Plug orders'});res.json({ok:true});
 }));
 app.post('/api/account/confirm-link',wrap(async(req,res)=>{
 if(!req.user)fail(401,'Sign in first.');const t=z.string().length(64).parse(req.body.token);
 const linked=await db.tx(async()=>{const h=hash(t);const c=await db.one('SELECT * FROM order_claims WHERE token_hash=? AND user_id=? AND expires_at>?',[h,req.user.id,Date.now()]);if(!c)fail(400,'This link has expired or belongs to another account.');const result=await db.query('UPDATE orders SET user_id=? WHERE user_id IS NULL AND email=? AND created_at<=? AND sales_archived=0',[req.user.id,req.user.email,c.cutoff]);await db.query('DELETE FROM order_claims WHERE token_hash=?',[h]);return result.changes;});res.json({linked});
 }));
}
