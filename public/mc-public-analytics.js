/* Opt-in analytics on standalone public donation guides only. */
(() => {
  'use strict';
  const id = 'G-F311NXNCZT', key = 'mc_public_analytics_v1';
  const origin = 'https://mamta-care-website.vercel.app';
  const titles = {
    '/hair-donation/hyderabad':'Hair donation in Hyderabad',
    '/te/hair-donation/hyderabad':'Hair donation in Hyderabad (Telugu)',
    '/hair-donation/india':'Hair donation in India'
  };
  for(const code of ['hi','te','ta','kn','ml','mr','bn','gu','pa','or','as','ur','ne']) titles['/'+code+'/hair-donation/india']='Hair donation in India ('+code+')';
  const path = location.pathname.replace(/\/+$/, '');
  if(location.origin !== origin || !Object.hasOwn(titles,path) || location.hash) return;
  const allowed = {utm_source:['instagram','google','facebook','whatsapp'],utm_medium:['social','organic','referral'],utm_campaign:['hyderabad_hair_donation','india_hair_donation']};
  const params = new URLSearchParams(location.search), seen = new Set();
  for(const [k,v] of params){
    if(!Object.hasOwn(allowed,k)||!allowed[k].includes(v)||seen.has(k)) return;
    seen.add(k);
  }
  let ref='';
  try {
    if(document.referrer){
      const u=new URL(document.referrer);
      if(u.search||u.hash) return;
      if(u.origin===origin){
        if(u.pathname!=='/'&&u.pathname!=='/languages'&&!Object.hasOwn(titles,u.pathname)) return;
        ref=origin+'/';
      }else if(['www.google.com','www.google.co.in','google.com','instagram.com','www.instagram.com','l.instagram.com','facebook.com','www.facebook.com','l.facebook.com','lm.facebook.com'].includes(u.hostname)) ref=u.origin+'/';
      else return;
    }
  }catch{return;}
  const te=document.documentElement.lang.startsWith('te');
  let started=false;
  function read(){try{return localStorage.getItem(key);}catch{return null;}}
  function write(v){try{localStorage.setItem(key,v);}catch{}}
  function start(){
    if(started)return;
    started=true;
    window['ga-disable-'+id]=false;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(arguments);};
    const url=origin+path+(params.toString()?'?'+params.toString():'');
    const data={page_location:url,page_referrer:ref,page_title:titles[path]};
    window.gtag('js',new Date());
    window.gtag('config',id,{...data,send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
    window.gtag('event','page_view',data);
    const tag=document.createElement('script');tag.async=true;tag.referrerPolicy='no-referrer';tag.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.appendChild(tag);
  }
  const box=document.createElement('aside');box.setAttribute('aria-label','Optional analytics preferences');
  box.style.cssText='max-width:960px;margin:18px auto;padding:12px;color:#17372e;background:#f4f8f5;border:1px solid #dbe8de;border-radius:8px;font:14px/1.5 system-ui,sans-serif';
  function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='padding:8px 12px;margin:4px;border:1px solid #145c46;border-radius:6px;background:white;color:#145c46;font:inherit;cursor:pointer';b.addEventListener('click',fn);return b;}
  function compact(){box.replaceChildren(button(te?'విశ్లేషణ సెట్టింగ్‌లు':'Analytics preferences',settings));}
  function settings(){
    box.replaceChildren();
    const p=document.createElement('p');p.textContent=te?'ఐచ్ఛిక వెబ్‌సైట్ విశ్లేషణ: Google Analytics ద్వారా పేజీ సందర్శనలు, సుమారు నగరం మరియు ట్రాఫిక్ మూలాన్ని కొలవడానికి అనుమతిస్తారా?':'Optional website analytics: allow Google Analytics to measure visits, approximate city and traffic source? You can decline without affecting services.';
    const a=document.createElement('a');a.href='/privacy-policy.html';a.textContent=te?'గోప్యతా విధానం':'Privacy policy';a.style.cssText='display:inline-block;margin:4px;color:#145c46';
    box.append(p,button(te?'అనుమతించు':'Allow analytics',()=>{write('yes');start();compact();}),button(te?'వద్దు':'Decline',()=>{write('no');window['ga-disable-'+id]=true;if(started)location.reload();else compact();}),a);
  }
  document.body.appendChild(box);
  const choice=read();if(choice==='yes'){start();compact();}else if(choice==='no'){compact();}else settings();
})();
