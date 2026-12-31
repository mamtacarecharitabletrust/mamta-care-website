import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {languages,languageNames,languagePath,englishGuide} from "../src/data/languages.mjs";
import {guides,draftTitles} from "../src/data/guide-translations.mjs";

const root="dist", base="https://mamta-care-website.vercel.app", brand="Mamta Care Charitable Trust";
const approved=languages.filter(l=>!l.review);
const hreflang=approved.filter(l=>l.code.length===2);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const alternates=()=>hreflang.map(l=>`<link rel="alternate" hreflang="${l.code}" href="${base+languagePath(l.code)}">`).join("\n")+`\n<link rel="alternate" hreflang="x-default" href="${base+languagePath("en")}">`;
const list=()=>`<ul class="languages">${languages.map(l=>`<li><a href="${languagePath(l.code)}" data-guide-language="${l.code}"><strong lang="${l.code}" dir="${l.dir||"ltr"}">${esc(l.name)}</strong><span lang="en">${esc(languageNames[l.code])}</span>${l.review?'<small lang="en">English guidance · translation pending</small>':''}</a></li>`).join("")}</ul>`;
const head=(l,title,desc,url)=>`<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} | Mamta Care</title><meta name="description" content="${esc(desc)}"><meta name="robots" content="${l.review?"noindex,follow":"index,follow"}"><link rel="canonical" href="${base+url}">${l.review?"":alternates()}<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)} | Mamta Care"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${base+url}"><meta property="og:image" content="${base}/regional-guides/trust-logo.jpeg"><meta name="twitter:card" content="summary"><link rel="stylesheet" href="/language-guide.css">`;
function schema(l,title,desc,url){
 const data={"@context":"https://schema.org","@graph":[
 {"@type":["NGO","Organization"],"@id":base+"/#organization",name:brand,url:base+"/",logo:base+"/regional-guides/trust-logo.jpeg",areaServed:{"@type":"Country",name:"India"}},
 {"@type":"WebSite","@id":base+"/#website",url:base+"/",name:brand,publisher:{"@id":base+"/#organization"}},
 {"@type":"WebPage","@id":base+url+"#webpage",url:base+url,name:title,description:desc,inLanguage:l.code,isPartOf:{"@id":base+"/#website"}},
 {"@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:brand,item:base+"/"},{"@type":"ListItem",position:2,name:title,item:base+url}]}
 ]};
 return '<script type="application/ld+json">'+JSON.stringify(data).replace(/</g,"\\u003c")+'</script>';
}
const header=`<header class="guide-header"><a class="guide-brand" href="/"><img src="/regional-guides/trust-logo.jpeg" alt="" width="54" height="54"><span>Mamta Care<br><small>Charitable Trust</small></span></a><a class="guide-language" href="/languages">🌐 <span lang="en">Languages</span></a></header>`;
const footer=`<footer class="guide-footer"><a href="/" lang="en">Mamta Care Charitable Trust</a> · <a href="/official-documents" lang="en">Official trust documents</a> · <a href="/privacy-policy.html" lang="en">Privacy policy</a></footer><script defer src="/language-preferences.js"></script>`;
mkdirSync(join(root,"language-guides"),{recursive:true});
for(const l of languages.filter(x=>x.code!=="en")){
 const data=guides[l.code], url=languagePath(l.code);
 let title,desc,body;
 if(l.review){
   title=draftTitles[l.code]||l.name;
   desc="Translation pending native-language review. Read the English guide for current instructions.";
   const [englishTitle,intro,prepare,collection,track,wig,register,trackLabel,wigLabel,contact]=englishGuide;
   body=`<h1>${esc(title)}</h1><article lang="en" dir="ltr"><div class="guide-notice"><strong>Translation awaiting review</strong><p>The current English guidance is provided below so you can continue. The instructions have not yet been verified in this language.</p></div><h2>${esc(englishTitle)}</h2><p class="guide-lead">${esc(intro)}</p><a class="guide-action" href="/hair-registration">${esc(register)}</a><ol class="guide-steps"><li>${esc(prepare)}</li><li>${esc(collection)}</li><li>${esc(track)}</li></ol><section class="guide-wig"><p>${esc(wig)}</p><a class="guide-action secondary" href="/wig-assistance-preview-v7.html">${esc(wigLabel)}</a></section><div class="guide-links"><a href="/track-your-hair-donation">${esc(trackLabel)}</a><a href="tel:+918500012190">${esc(contact)}</a></div><p class="guide-note">Registration and application forms are currently in English.</p></article>`;
 }else{
   if(!data || data.length!==10 || data.some(x=>typeof x!=="string"||!x.trim())) throw Error("Incomplete translation: "+l.code);
   const [h,intro,prepare,collection,track,wig,register,trackLabel,wigLabel,contact]=data;
   title=h;desc=intro;
   body=`<article><h1>${esc(h)}</h1><p class="guide-lead">${esc(intro)}</p><a class="guide-action" href="/hair-registration">${esc(register)} <span aria-hidden="true">↗</span></a><ol class="guide-steps"><li>${esc(prepare)}</li><li>${esc(collection)}</li><li>${esc(track)}</li></ol><section class="guide-wig"><p>${esc(wig)}</p><a class="guide-action secondary" href="/wig-assistance-preview-v7.html">${esc(wigLabel)}</a></section><div class="guide-links"><a href="/track-your-hair-donation">${esc(trackLabel)}</a><a href="tel:+918500012190">${esc(contact)}</a></div><p lang="en" class="guide-note">This is an informational translation. The existing registration, eligibility and application forms are currently in English. Please contact the team if you need help.</p></article>`;
   if(l.code==="te") body+=`<section><h2>హైదరాబాద్ మరియు సికింద్రాబాద్</h2><p>స్థానిక సేకరణ మరియు కొరియర్ వివరాల కోసం <a href="/te/hair-donation/hyderabad">హైదరాబాద్ జుట్టు దానం మార్గదర్శిని</a> చూడండి.</p></section>`;
 }
 const html=`<!doctype html><html lang="${l.code}" dir="${l.dir||"ltr"}"><head>${head(l,title,desc,url)}${l.review?"":schema(l,title,desc,url)}</head><body>${header}<main class="guide-main">${body}<details class="guide-directory"><summary lang="en">Choose another language</summary>${list()}</details></main>${footer}${l.review?'':'<script defer src="/mc-public-analytics.js"></script>'}</body></html>`;
 writeFileSync(join(root,"language-guides",l.code+".html"),html);
}
const directoryUrl="/languages";
const directory=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hair donation guide in Indian languages | Mamta Care</title><meta name="description" content="Choose your language to read Mamta Care's hair donation guide. Learn about courier donation across India, preparation and wig assistance."><link rel="canonical" href="${base+directoryUrl}"><link rel="stylesheet" href="/language-guide.css"></head><body>${header}<main class="guide-main"><h1>Hair donation in your language</h1><p class="guide-lead">Choose a language for hair donation guidance. Pending translations show current English instructions. Registration and application forms remain in English.</p>${list()}<p><a href="/hair-donation/hyderabad">Hyderabad &amp; Secunderabad — English</a> · <a href="/te/hair-donation/hyderabad" lang="te">తెలుగు</a></p></main>${footer}</body></html>`;
writeFileSync(join(root,"language-guides","index.html"),directory);
writeFileSync(join(root,"languages.html"),directory);
const englishPath=join(root,"regional-guides","india.html");
let english=readFileSync(englishPath,"utf8");
english=english.replace("</head>",alternates()+
 `<meta property="og:image" content="${base}/regional-guides/trust-logo.jpeg"><meta name="twitter:card" content="summary"><script defer src="/language-preferences.js"></script></head>`);
english=english.replace("We offer doorstep collection in metropolitan cities.","Doorstep collection is arranged only where local availability is confirmed.")
 .replace("For doorstep service in a metro, including Delhi, Mumbai, Chennai and Kolkata, contact the team to arrange a visit.","In cities including Delhi, Mumbai, Chennai and Kolkata, contact the team to ask whether an appointment is available.")
 .replace("<h2>Find collection options for your city</h2>",`<section aria-label="Language versions"><h2>Read in your language</h2><p>Choose a <a href="/languages">language guide</a> — available Indian-language translations are independently accessible. Forms remain in English.</p></section><h2>Find collection options for your city</h2>`)
 .replace("</main>",`<section><h2>Courier-based hair donation across India</h2><p>Register first, then contact Mamta Care to confirm the current courier destination. Local doorstep collection is not guaranteed in any state or union territory; ask the team with your city and PIN code. This list describes nationwide courier eligibility, not branch offices.</p><h3>South India</h3><p>Andhra Pradesh, Telangana, Karnataka, Tamil Nadu, Kerala, Puducherry, Lakshadweep, Andaman and Nicobar Islands.</p><h3>West and Central India</h3><p>Maharashtra, Gujarat, Goa, Rajasthan, Madhya Pradesh, Chhattisgarh, Dadra and Nagar Haveli and Daman and Diu.</p><h3>North India</h3><p>Delhi, Haryana, Punjab, Chandigarh, Himachal Pradesh, Uttarakhand, Uttar Pradesh, Jammu and Kashmir, Ladakh.</p><h3>East and Northeast India</h3><p>Bihar, Jharkhand, Odisha, West Bengal, Sikkim, Assam, Arunachal Pradesh, Manipur, Meghalaya, Mizoram, Nagaland, Tripura.</p></section><p><a href="/wig-assistance-preview-v7.html">Request a free wig</a> · <a href="/donate">Support our work</a></p></main>`);
writeFileSync(englishPath,english);
// Preserve every existing sitemap URL; add only genuinely translated, indexable guides.
const sitemapPath=join(root,"sitemap.xml");
const sitemap=readFileSync(sitemapPath,"utf8");
const additions=[directoryUrl,...approved.filter(l=>l.code!=="en").map(l=>languagePath(l.code))];
writeFileSync(sitemapPath,sitemap.replace("</urlset>",additions.map(p=>"  <url><loc>"+base+p+"</loc></url>").join("\n")+"\n</urlset>"));
console.log("Language guides: "+approved.length+" indexable (including English); "+languages.filter(l=>l.review).length+" explicitly noindex pending translation.");
