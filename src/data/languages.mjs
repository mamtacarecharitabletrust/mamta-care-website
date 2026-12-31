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

// English names help visitors find the correct script even when their
// device doesn't have a font for the preferred language.
export const languageNames = Object.freeze({
 en:"English",hi:"Hindi",te:"Telugu",ta:"Tamil",kn:"Kannada",ml:"Malayalam",mr:"Marathi",
 bn:"Bengali",gu:"Gujarati",pa:"Punjabi",or:"Odia",as:"Assamese",ur:"Urdu",ne:"Nepali",
 sa:"Sanskrit",kok:"Konkani",sd:"Sindhi",ks:"Kashmiri",doi:"Dogri",mai:"Maithili",
 mni:"Manipuri",brx:"Bodo",sat:"Santali"
});
export const englishGuide = Object.freeze([
 "Hair donation in India for cancer patients",
 "Mamta Care Charitable Trust helps donors across India give hair for wigs for people experiencing hair loss during cancer treatment.",
 "Register before cutting. A haircut donation requires at least 14 usable inches (35.56 cm), excluding split ends. A complete head shave is entirely voluntary; contact the team about eligibility and secure the long sections before shaving.",
 "Give the team your city and PIN code. Local doorstep collection depends on confirmed availability. Courier donation is available nationwide after registration; ask Mamta Care for the current shipping address and instructions.",
 "Keep your registration ID and courier tracking number. Use the donation tracking page to follow your donation and access your certificate after verification.",
 "Wigs are provided free of purchase cost to eligible cancer patients. Applications are reviewed; any applicable security deposit and return conditions are explained in the existing application and agreement.",
 "Register to donate hair","Track your donation","Request a free wig","Contact Mamta Care"
]);
export const languageGuideFile=code=>code==="en"?"/regional-guides/india.html":languages.some(l=>l.code===code)?"/language-guides/"+code+".html":"/languages.html";
