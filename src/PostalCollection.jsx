import React,{useEffect,useMemo,useRef,useState} from "react";
import {ArrowRight,CheckCircle2,MapPin,Search,Info} from "lucide-react";
import {DIRECTORY_COUNTS,parsePostalDirectory,lookupPostalLocation} from "./data/postal-directory.mjs";

export default function PostalCollection(){
 const [db,setDb]=useState(null),[load,setLoad]=useState("idle"),[query,setQuery]=useState(""),[checked,setChecked]=useState(""),[limit,setLimit]=useState(10),[invalid,setInvalid]=useState(false),[checkCount,setCheckCount]=useState(0);
 const root=useRef(null);
 const start=()=>setLoad(old=>old==="idle"?"loading":old);
 useEffect(()=>{
  if(!root.current)return;
  if(!("IntersectionObserver" in window)){start();return;}
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){start();observer.disconnect()}
  },{rootMargin:"300px"});
  observer.observe(root.current);return ()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  if(load!=="loading")return;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);let active=true;
  fetch("/areas.txt",{signal:controller.signal,cache:"force-cache"}).then(r=>{
   if(!r.ok)throw Error("Directory unavailable");
   return r.text();
  }).then(raw=>{const parsed=parsePostalDirectory(raw);if(active){setDb(parsed);setLoad("ready")}})
  .catch(()=>{if(active)setLoad("error")}).finally(()=>clearTimeout(timer));
  return()=>{active=false;clearTimeout(timer);controller.abort()};
 },[load]);
 const result=useMemo(()=>checked?lookupPostalLocation(db,checked):null,[checked,db]);
 const ready=!!result&&load!=="loading"&&load!=="idle";
 function check(value){
  const candidate=lookupPostalLocation(null,value);
  setInvalid(candidate.kind==="invalid");
  setLimit(10);
  if(candidate.kind==="invalid"){setChecked("");return}
  setQuery(candidate.query);setChecked(candidate.query);setCheckCount(n=>n+1);start();
 }
 function edit(value){
  setQuery(value);setChecked("");setInvalid(false);setLimit(10);start();
 }
 return <section ref={root} className="mc-plan-card mc-postal-card mc-postal-simple" aria-labelledby="mc-postal-title">
  <p className="mc-experience-eyebrow"><MapPin size={17}/> Pan-India hair donation</p>
  <h3 id="mc-postal-title">Find your location</h3>
  <p>Enter your city, town or PIN code. Only one is needed.</p>
  <form className="mc-postal-lookup" onSubmit={e=>{e.preventDefault();check(query)}}>
   <label htmlFor="mc-location-input">City or PIN code</label>
   <div className="mc-postal-input-row"><div className="mc-search-input"><Search size={18} aria-hidden="true"/><input id="mc-location-input" type="search" value={query} onFocus={start} onChange={e=>edit(e.target.value)} placeholder="Hyderabad or 500003" autoComplete="off" maxLength={100} aria-invalid={invalid||undefined} aria-describedby={invalid?"mc-location-error":undefined}/></div><button className="mc-action mc-primary" type="submit">Check location <ArrowRight size={17}/></button></div>
   {invalid&&<p id="mc-location-error" className="mc-experience-error" role="alert">Enter a valid six-digit PIN code or a place name.</p>}
  </form>
  {!checked&&<div className="mc-postal-quick mc-postal-local"><button type="button" onClick={()=>check("Hyderabad")}>Hyderabad</button><button type="button" onClick={()=>check("Secunderabad")}>Secunderabad</button></div>}
  {checked&&!ready&&<p className="mc-postal-status" role="status">Checking India’s postal directory…</p>}
  {ready&&<div className={"mc-postal-answer"+(result.kind==="found"?" is-found":"")} role="status" aria-live="polite">
   {result.kind==="found"?<CheckCircle2 size={23} aria-hidden="true"/>:<Info size={23} aria-hidden="true"/>}
   <div><strong>{result.kind==="found"?(result.isPin?"PIN code found":"Matching locations found"):result.kind==="not-found"?"Location not found in the directory":"Postal directory temporarily unavailable"}</strong>
    <p>{result.kind==="found"?<>{result.query}{result.regions.length===1?" · "+result.regions[0]:""}{!result.isPin?" · "+result.pinCount.toLocaleString("en-IN")+" matching PIN code"+(result.pinCount===1?"":"s"):""}</>:<>You can still register for nationwide courier donation.</>}</p>
    {result.kind==="unavailable"&&<button className="mc-text-link" type="button" onClick={()=>setLoad("loading")}>Retry location check</button>}
   </div>
  </div>}
  <div className="mc-register-first">
   <div className="mc-register-copy"><strong>Register first</strong><p>Get your registration ID before cutting. Doorstep collection is subject to team confirmation, and courier donation is available across India.</p></div>
   <div className="mc-register-destination"><span key={checkCount} className={"mc-register-arrow"+(checked?" is-guiding":"")} aria-hidden="true"/><a href="/hair-registration" className="mc-action mc-primary mc-register-now">Register Now</a></div>
  </div>
  {result?.kind==="found"&&ready&&<details key={checked} className="mc-postal-details"><summary>View matching postal locations ({result.matches.length.toLocaleString("en-IN")})</summary><div className="mc-postal-results" aria-label="Matching postal locations">
   {result.matches.slice(0,limit).map((entry,i)=><div className="mc-postal-location" key={entry.pin+entry.name+i}><strong>{entry.name} · {entry.pin}</strong><small>{[entry.district,entry.state].filter(Boolean).join(" · ")||"Administrative details not listed"}</small></div>)}
   {result.matches.length>limit&&<button className="mc-postal-more" type="button" onClick={()=>setLimit(l=>l+20)}>Show more places</button>}
  </div></details>}
  <details className="mc-postal-source"><summary>Directory coverage and source</summary><p>{DIRECTORY_COUNTS.pins.toLocaleString("en-IN")} unique PIN codes · {DIRECTORY_COUNTS.offices.toLocaleString("en-IN")} post-office entries. All 28 states and 8 union territories. Based on the October 2025 snapshot of the <a target="_blank" rel="noopener noreferrer" href="https://www.data.gov.in/resource/all-india-pincode-directory-till-last-month">India Post PIN Directory</a>, via <a target="_blank" rel="noopener noreferrer" href="https://github.com/devzoy/indian-pincode">indian-pincode</a>, under the <a target="_blank" rel="noopener noreferrer" href="https://www.data.gov.in/Godl">Government Open Data License – India</a>. New and renamed areas may not appear; the directory does not certify collection availability.</p></details>
 </section>
}
