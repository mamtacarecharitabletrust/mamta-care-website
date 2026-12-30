(() => {
  "use strict";
  const key="mc-guide-language";
  document.addEventListener("click",e=>{
    const a=e.target.closest?.("a[data-guide-language]");
    if(!a)return;
    try{localStorage.setItem(key,a.dataset.guideLanguage);}catch{}
  });
  // A direct visit is also a deliberate language choice; never redirect the visitor automatically.
  const match=location.pathname.match(/^\/([a-z]{2,3})\/hair-donation\/india\/?$/);
  try {
    if(match) localStorage.setItem(key,match[1]);
    else if(location.pathname.replace(/\/$/,"")==="/hair-donation/india") localStorage.setItem(key,"en");
  } catch {}
})();
