import {defaults} from './defaults.mjs';
import {suppliedBanners} from '../shared/storefront.mjs';

export function normalizeSettings(input = {}) {
  const normalized={...structuredClone(defaults),...input,
    copy:{...defaults.copy,...input.copy},socials:{...defaults.socials,...input.socials},
    socialEnabled:{...defaults.socialEnabled,...input.socialEnabled},socialPlacement:{...defaults.socialPlacement,...input.socialPlacement},
    banners:{...structuredClone(defaults.banners),...input.banners},
    advertising:{...defaults.advertising,...input.advertising},
    footerBanners:{portrait:{...defaults.footerBanners.portrait,...input.footerBanners?.portrait},landscape:{...defaults.footerBanners.landscape,...input.footerBanners?.landscape}},
    carousel:{...defaults.carousel,...input.carousel},
  };
  const art={'/media/catalogue/absolut-original.jpeg':'/media/cutouts/absolut-vodka.webp','/media/catalogue/absolut-citron.jpg':'/media/cutouts/absolut-citron.webp','/media/catalogue/johnnie-walker-black.webp':'/media/cutouts/johnnie-walker-black-label-70cl.webp','/media/catalogue/hennessy-vs.png':'/media/cutouts/hennessy-vs-75cl.webp'};
  for(const key of ['recipes','discoveryCards'])normalized[key]=(normalized[key]||[]).map(c=>({...c,image:art[c.image]||c.image}));
  for(const banner of Object.values(normalized.footerBanners))banner.image=art[banner.image]||banner.image;
  return normalized;

}
export function upgradeSettings(input) {
  const result=normalizeSettings(input);
  const existing=input.banners?.home||[];
  const suppliedPaths=new Set(suppliedBanners.map(s=>s.image));
  const custom=existing.filter(s=>!suppliedPaths.has(s.image)&&(s.image||s.title!=='Good taste.\nGreat company.'));
  result.banners.home=[...structuredClone(suppliedBanners),...custom];
  result.sections=[...(input.sections||defaults.sections)];
  for(const section of defaults.sections)if(!result.sections.some(s=>s.type===section.type))result.sections.push({...section});
  return result;
}
