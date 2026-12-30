// BCP 47 language tags. Drafts are deliberately excluded from indexable alternates.
// Google Search supports ISO 639-1 hreflang language codes; other locales still have valid HTML lang.
export const languages = [
 {code:"en",name:"English"}, {code:"hi",name:"हिन्दी"}, {code:"te",name:"తెలుగు"},
 {code:"ta",name:"தமிழ்"}, {code:"kn",name:"ಕನ್ನಡ"}, {code:"ml",name:"മലയാളം"},
 {code:"mr",name:"मराठी"}, {code:"bn",name:"বাংলা"}, {code:"gu",name:"ગુજરાતી"},
 {code:"pa",name:"ਪੰਜਾਬੀ"}, {code:"or",name:"ଓଡ଼ିଆ"}, {code:"as",name:"অসমীয়া"},
 {code:"ur",name:"اردو",dir:"rtl"}, {code:"ne",name:"नेपाली"},
 {code:"sa",name:"संस्कृतम्",review:true}, {code:"kok",name:"कोंकणी",review:true},
 {code:"sd",name:"سنڌي",dir:"rtl",review:true}, {code:"ks",name:"کٲشُر",dir:"rtl",review:true},
 {code:"doi",name:"डोगरी",review:true}, {code:"mai",name:"मैथिली",review:true},
 {code:"mni",name:"মৈতৈলোন্",review:true}, {code:"brx",name:"बड़ो",review:true},
 {code:"sat",name:"ᱥᱟᱱᱛᱟᱲᱤ",review:true}
];
export const languagePath=code=>code==="en"?"/hair-donation/india":"/"+code+"/hair-donation/india";
