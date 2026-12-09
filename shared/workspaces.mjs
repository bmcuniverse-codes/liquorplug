export const operational = ['overview','orders','products','inventory','customers','zones','coupons','taxonomy','team','audit','system'];
export function available(role,policy=operational) {
  if(role==='developer')return [...operational,'content','notifications','import','control'];
  if(!['owner','manager','staff'].includes(role))return [];
  return operational.filter(x=>policy.includes(x)&&(role==='owner'||x!=='team')&&(role!=='staff'||['orders','system','audit'].includes(x)));
}
export const featuredSlugs=['martell-vs-single-distillery-70cl','hennessy-vs-75cl','glenfiddich-15-years-70cl','hennessy-vsop-70cl','moet-nectar-imperial-demi-sec-75cl','glenfiddich-12-years-70cl','johnnie-walker-black-label-70cl','jameson-black-barrel-70cl'];
export const brandPicks=['hennessy-cognac','martell-cognac','glenfiddich','highland-park-whisky','don-julio','macallan','jack-daniels','jameson-irish-whiskey','absolut-vodka','glenlivet','glenmorangie','baileys','belvedere-vodka','bacardi','patron','casamigos','ballantines','singleton'];
