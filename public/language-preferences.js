(() => {
  "use strict";
  const key="mc-guide-language";
  document.addEventListener("click",e=>{
    const a=e.target.closest?.("a[data-guide-language]");
    if(!a)return;
    try{localStorage.setItem(key,a.dataset.guideLanguage);}catch{}
  });
  // Highlight the previously chosen language if the directory is open.
  try {const selected=localStorage.getItem(key);for(const a of document.querySelectorAll("a[data-guide-language]")){if(a.dataset.guideLanguage===selected)a.setAttribute("aria-current","true")}}catch{}
  // A direct visit is also a deliberate language choice; never redirect the visitor automatically.
  const match=location.pathname.match(/^\/([a-z]{2,3})\/hair-donation\/india\/?$/)||location.pathname.match(/^\/languages\/([a-z]{2,3})\/?$/)||location.pathname.match(/^\/language-guides\/([a-z]{2,3})\.html$/);
  try {
    if(match) localStorage.setItem(key,match[1]);
    else if(location.pathname.replace(/\/$/,"")==="/hair-donation/india") localStorage.setItem(key,"en");
  } catch {}
})();
