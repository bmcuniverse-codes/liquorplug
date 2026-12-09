import React,{useState,useEffect,useRef} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {api,money} from './api';
import {useStore,ProductCard} from './main';
import {brandPicks,featuredSlugs} from '../shared/workspaces.mjs';
import {SocialIcon} from './social-icons';
export function useShelf(slugs){
 const [items,set]=useState([]);const key=slugs.join(',');const [version,bump]=useState(0);useEffect(()=>{const cb=()=>bump(n=>n+1);window.addEventListener('lp:catalog-refresh',cb);return()=>window.removeEventListener('lp:catalog-refresh',cb)},[]);
 useEffect(()=>{let live=true;if(!key){set([]);return}api('/shelf?slugs='+encodeURIComponent(key)).then(r=>live&&set(r)).catch(()=>live&&set([]));return()=>{live=false}},[key,version]);return items;
}
export function Ribbon({brandsOnly=false}){
 const {settings,brands}=useStore();const a=settings.studio||{};
 const products=useShelf(brandsOnly?[]:(a.productSlugs??featuredSlugs));
 const entries=brandsOnly?(a.brandSlugs??brandPicks).map(x=>brands.find(b=>b.slug===x)).filter(Boolean):products;
 const [paused,pause]=useState(false);if(!entries.length)return <p>New selections are on their way.</p>;
 const card=(e)=>brandsOnly?<Link className="brand-tile" to={'/shop?brand='+encodeURIComponent(e.name)}><img src={e.image} loading="lazy" alt={e.name}/></Link>:<ProductCard p={e}/>;
 return <div className={'ribbon '+(brandsOnly?'brands-ribbon':'products-ribbon')}><button type="button" className="motion-toggle" onClick={()=>pause(!paused)} aria-pressed={paused}>{paused?'Resume motion':'Pause motion'}</button><div className={'ribbon-window'+(paused?' paused':'')} style={{'--tempo':(brandsOnly?a.brandSpeed||65:a.productSpeed||80)+'s'}}><div className="ribbon-track">{[0,1].map(i=><div className="ribbon-group" key={i} aria-hidden={i?true:undefined} inert={i?true:undefined}>{entries.map(e=><div key={e.id}>{card(e)}</div>)}</div>)}</div></div></div>
}
export function HeaderSearch({close}){
 const [term,set]=useState(''),[hits,show]=useState(null); const ref=useRef(null);
 useEffect(()=>{ref.current?.focus()},[]);
 useEffect(()=>{let alive=true;show(null);if(term.trim().length<2)return;const timer=setTimeout(()=>api('/products?limit=5&q='+encodeURIComponent(term.trim())).then(r=>alive&&show(r.products)).catch(()=>alive&&show([])),180);return()=>{alive=false;clearTimeout(timer)}},[term]);
 return <div className="inline-search" id="inline-search" onKeyDown={e=>{if(e.key==='Escape')close()}}><input ref={ref} type="search" aria-label="Search products" placeholder="Search drinks or brands…" value={term} onChange={e=>set(e.target.value)}/><button onClick={close} aria-label="Close search">×</button>{hits&&<div className="search-hits">{hits.length?hits.map(p=><Link key={p.id} onClick={close} to={'/product/'+p.slug}><span>{p.name}</span><b>{money(p.price)}</b></Link>):<p>No matching drinks.</p>}<Link to={'/shop?q='+encodeURIComponent(term)} onClick={close}>See all results →</Link></div>}</div>
}
export function StoreDecor(){
 const {settings}=useStore();const loc=useLocation();const a=settings.studio||{};const [promo,set]=useState(false);const key='lp_offer_'+JSON.stringify([a.promoCode,a.promoText,a.promoSlugs]);const home=loc.pathname==='/';
 const [adult,setAdult]=useState(()=>!settings.ageCheck||localStorage.getItem('lp_adult')==='yes');
 useEffect(()=>{const cb=()=>setAdult(true);window.addEventListener('lp:adult',cb);return()=>window.removeEventListener('lp:adult',cb)},[]);
 const items=useShelf(home&&adult&&a.promoEnabled?(a.promoSlugs||[]):[]);
 useEffect(()=>{set(false);if(!home||!adult||!a.promoEnabled||!a.promoCode||sessionStorage.getItem(key))return;let alive=true;const t=setTimeout(async()=>{try{const p=await api('/offer');if(alive&&p.active)set(true)}catch{}},1400);return()=>{alive=false;clearTimeout(t)}},[home,adult,key,a.promoEnabled]);
 const close=()=>{sessionStorage.setItem(key,'1');set(false)};
 const dialog=useRef(null);useEffect(()=>{if(promo){dialog.current?.showModal();}else{dialog.current?.close()}},[promo]);
 if(/^\/(admin|developer)(?:\/|$)/.test(loc.pathname))return null;
 return <>{a.effect&&a.effect!=='none'&&<div className={'season-fx fx-'+a.effect} aria-hidden="true">{Array.from({length:18},(_,i)=><i key={i} style={{left:(i*37%101)+'%',animationDelay:-(i*.77)+'s',animationDuration:(5+i%7)+'s','--h':(i*39)+'deg'}}/>)}</div>}{settings.whatsapp&&<a className="floating-chat" href={'https://wa.me/'+settings.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Chat with Liquor Plug on WhatsApp"><SocialIcon name="whatsapp"/></a>}
 <dialog className="offer-dialog" ref={dialog} onCancel={close}><button className="offer-close" onClick={close} aria-label="Close offer">×</button><p className="eyebrow">A LITTLE EXTRA</p><h2>{a.promoText||'An offer for your next order'}</h2><p>Use <strong>{a.promoCode}</strong> at checkout.</p><div>{items.map(p=><Link key={p.id} to={'/product/'+p.slug} onClick={close}><img src={p.image} alt=""/>{p.name}</Link>)}</div><Link className="button" onClick={close} to="/shop">Shop the offer →</Link></dialog></>
}
