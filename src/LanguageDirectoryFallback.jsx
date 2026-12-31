import React,{useEffect,useState} from "react";
import {useParams} from "react-router-dom";
import {languages,languageNames,languagePath,languageGuideFile,englishGuide} from "./data/languages.mjs";
import {guides,draftTitles} from "./data/guide-translations.mjs";
import "./styles/language-fallback.css";
const KEY="mc-guide-language";
export function LanguageDirectoryFallback(){
 const [preferred,setPreferred]=useState("");
 useEffect(()=>{try{setPreferred(localStorage.getItem(KEY)||"")}catch{}},[]);
 return <section className="mc-language-fallback" aria-labelledby="mc-directory-title">
  <a href="/">Home</a><h1 id="mc-directory-title">Choose your language</h1><p>Read Mamta Care’s hair donation guidance in your preferred language. Registration and application forms currently remain in English.</p>
  <div className="mc-language-grid">{languages.map(l=><a key={l.code} lang={l.code} dir={l.dir||"ltr"} href={languageGuideFile(l.code)} onClick={()=>{try{localStorage.setItem(KEY,l.code)}catch{}}} className={l.code===preferred?"preferred":""}><strong>{l.name}</strong><span lang="en">{languageNames[l.code]}</span>{l.review&&<small lang="en">English guidance · translation pending</small>}</a>)}</div>
  <p><a href="/hair-donation/hyderabad">Hyderabad &amp; Secunderabad — English</a> · <a href="/te/hair-donation/hyderabad" lang="te">తెలుగు</a></p>
 </section>
}
export function LanguageGuideFallback({english=false}){
 const {locale}=useParams(),code=english?"en":locale,language=languages.find(l=>l.code===code);
 useEffect(()=>{if(language)try{localStorage.setItem(KEY,language.code)}catch{}},[language]);
 if(!language)return <LanguageDirectoryFallback/>;
 const [title,intro,prepare,collection,track,wig,register,trackLabel,wigLabel,contact]=guides[code]||englishGuide;
 return <section className="mc-language-fallback" lang={language.review?"en":code} dir={language.dir&&!language.review?language.dir:"ltr"}>
  <a href="/languages.html" lang="en">← All languages</a>
  {language.review&&<div className="mc-language-notice"><strong lang={code}>{draftTitles[code]||language.name}</strong><p>Translation is awaiting review. The complete current English guidance is available below.</p></div>}
  <h1>{title}</h1><p>{intro}</p><a className="mc-home-button mc-lang-primary" href="/hair-registration">{register}</a>
  <ol><li>{prepare}</li><li>{collection}</li><li>{track}</li></ol>
  <div className="mc-language-notice"><p>{wig}</p><a className="mc-home-button mc-lang-primary" href="/wig-assistance-preview-v7.html">{wigLabel}</a></div>
  <p><a href="/track-your-hair-donation">{trackLabel}</a> · <a href="tel:+918500012190">{contact}</a></p>
  <p lang="en">Registration and application forms are currently in English.</p>
  <a href={languagePath(code)} lang="en">Canonical language guide</a>
 </section>
}
