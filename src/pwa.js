export let installEvent=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;window.dispatchEvent(new Event('lp:install-ready'))});
export function clearInstall(){installEvent=null}
let registration,waiting;
export function applyUpdate(){if(waiting){navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});waiting.postMessage('ACTIVATE_UPDATE')}else location.reload()}
export async function checkUpdate(){try{await registration?.update();if(registration?.waiting)offer(registration.waiting)}catch{/* retry when online */}}
function offer(worker){waiting=worker;window.dispatchEvent(new Event('lp:update'))}
export function hasUpdate(){return !!waiting}
if(import.meta.env.PROD&&'serviceWorker' in navigator&&window.isSecureContext){
 const start=async()=>{try{registration=await navigator.serviceWorker.register('/service-worker.js',{scope:'/',updateViaCache:'none'});
 if(registration.waiting)offer(registration.waiting);registration.addEventListener('updatefound',()=>{const w=registration.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)offer(w)})});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});window.addEventListener('pageshow',checkUpdate)}catch{}};
 if(document.readyState==='complete')start();else window.addEventListener('load',start,{once:true});
}
