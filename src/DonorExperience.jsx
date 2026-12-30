import React,{useEffect,useRef,useState} from "react";
import {ArrowRight,ArrowUpRight,Camera,CheckCircle2,HeartHandshake,MapPin,Ruler,Scissors,Sparkles,Sprout} from "lucide-react";
import scanFrame from "./data/hair-scan-frame.mjs";
import "./styles/donor-experience.css";

const officialChat="https://wa.me/918500012190";
const chatLink=message=>officialChat+"?text="+encodeURIComponent(message);
const STEP_SERVICE=["Head and scalp massage","Hair oil application","Relaxation massage","Neck and shoulder massage","Back massage","Hand and arm massage","Foot and leg massage","Full-body massage","Help me choose"];
const HAIR_TYPES=["Shaved or no hair","Straight","Wavy","Curly","Coily","Not sure"];
const OIL_CHOICES=["100% natural oils requested","Oil-free session","Discuss ingredients first"];
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,16);
const emptyProfile={name:"",mobile:"",email:"",city:"",type:"",length:"",unit:"cm",service:"",oil:"",date:"",time:""};
const initialProfile=shaved=>({...emptyProfile,...(shaved?{type:HAIR_TYPES[0],length:"0"}:{})});

export function HairGrowthProgram({standalone=false}) {
 const [mode,setMode]=useState("");
 const [step,setStep]=useState(1);
 const [profile,setProfile]=useState(()=>initialProfile(standalone&&new URLSearchParams(window.location.search).get("after")==="head-shave"));
 const [problem,setProblem]=useState("");
 const panel=useRef(null);
 const heading=useRef(null);
 const trigger=useRef(null);
 useEffect(()=>{
  if(mode && !panel.current.open){panel.current.showModal();heading.current?.focus()}
 },[mode]);
 useEffect(()=>{if(mode)heading.current?.focus()},[step,mode]);
 const set=(key,value)=>{setProfile(p=>({...p,[key]:value,...(key==="type"&&value===HAIR_TYPES[0]?{length:"0"}:key==="type"&&p.type===HAIR_TYPES[0]?{length:""}:{})}));setProblem("")};
 function begin(which,event){
  trigger.current=event.currentTarget;
  setProfile(initialProfile(new URLSearchParams(window.location.search).get("after")==="head-shave"));setProblem("");setStep(1);setMode(which);
 }
 function dismiss(){setMode("");setProfile(initialProfile(false));setStep(1);setProblem("");trigger.current?.focus()}
 function next(event){
  event.preventDefault();
  if(step===1){
   if(!profile.name.trim()||!profile.city.trim()||!(/^(?:\+91\s?)?[6-9]\d{9}$/).test(profile.mobile.trim())){setProblem("Enter your name, city and a valid Indian mobile number.");return;}
  }else if(profile.date+"T"+profile.time<=today()){setProblem("Choose a future appointment date and time (India Standard Time).");return;}
  setStep(x=>x+1);
 }
 const requestMessage=()=>[
 "Hello Mamta Care, I would like to request a Hair Growth Program doorstep visit.",
 "Name: "+profile.name.trim(),"Mobile: "+profile.mobile.trim(),"Email: "+profile.email,"City/town: "+profile.city.trim(),
 "Hair type: "+profile.type,"Current hair length: "+profile.length+" "+profile.unit,"Service: "+profile.service,
 "Oil preference: "+profile.oil,"Preferred appointment: "+profile.date+" "+profile.time+" IST",
 "Please confirm availability, ingredients, any charges and appointment arrangements."
 ].join("\n");
 const select=(key,label,choices)=><label>{label}<select required value={profile[key]} onChange={e=>set(key,e.target.value)}><option value="">Choose…</option>{choices.map(v=><option key={v}>{v}</option>)}</select></label>;
 return <section id="hair-growth" className={"mc-donor-section mc-growth"+(standalone?" mc-growth-standalone":"")} aria-labelledby="mc-growth-title">
  <div className="mc-growth-copy">
   <p className="mc-experience-eyebrow"><Sparkles size={17}/> Women’s wellness · At home</p>
   {standalone?<h1 id="mc-growth-title">Mamta Care Hair Growth Program</h1>:<h2 id="mc-growth-title">Mamta Care Hair Growth Program</h2>}
   <p>Care at your pace, from a freshly shaved head to longer hair. All women are welcome, including those who have completed a head shave, and women who have not donated.</p>
   <div className="mc-growth-services"><span>Head &amp; scalp care</span><span>Relaxation</span><span>Body massage</span></div>
   <p>Choose your preferred doorstep visit. Request 100% natural oils or an oil-free session. Our team will confirm the ingredients, availability, any applicable charges and arrangements before the visit.</p>
   <div className="mc-experience-actions"><button className="mc-action mc-primary" type="button" onClick={e=>begin("join",e)}>Join &amp; request a visit <ArrowRight size={18}/></button><button className="mc-action mc-outline" type="button" onClick={e=>begin("signin",e)}>Member sign in</button></div>
   {!standalone&&<a className="mc-text-link" href="/hair-growth">Explore the program <ArrowUpRight size={16}/></a>}
  </div>
  <div className="mc-growth-visual">
   <span className="mc-growth-glow" aria-hidden="true"/>
   <div className="mc-growth-photo mc-growth-botanical"><div className="mc-growth-orb" aria-hidden="true"><Sprout size={80} strokeWidth={1.15}/></div><h3>Choose your visit</h3><p>From scalp care to complete relaxation, choose the routine that feels right for you.</p></div>
   <div className="mc-growth-caption"><HeartHandshake size={26}/><div><strong>Your next chapter</strong><span>From a fresh start to a personalised care routine.</span></div></div>
  </div>
  <dialog ref={panel} className="mc-experience-dialog" aria-labelledby="mc-grow-dialog-title" onClose={dismiss}>
   <button className="mc-dialog-close" type="button" onClick={()=>panel.current.close()} aria-label="Close Hair Growth Program">×</button>
   <p className="mc-experience-eyebrow">Mamta Care · Hair Growth Program</p>
   <h2 ref={heading} tabIndex={-1} id="mc-grow-dialog-title">{mode==="signin"?"Member sign in":step===1?"Join the program":step===2?"Plan a doorstep visit":"Review your visit request"}</h2>
   {mode==="signin"?<><p>Secure mobile-number sign-in requires an active SMS verification service. It is not available yet. Contact Mamta Care for help with your membership or visit.</p><a className="mc-action mc-primary" href={chatLink("Hello Mamta Care, I need help with my Hair Growth Program membership.")} target="_blank" rel="noopener noreferrer">Contact Mamta Care <ArrowUpRight size={17}/></a></>:step<3?<form onSubmit={next} className="mc-growth-form">
    <p>Step {step} of 2 · {step===1?"Your details":"Your preferences"}</p>
    {step===1?<div className="mc-growth-fields">
      <label>Full name<input required maxLength={90} autoComplete="name" value={profile.name} onChange={e=>set("name",e.target.value)}/></label>
      <label>Mobile number<input required type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit Indian number" pattern="(?:\+91\s?)?[6-9][0-9]{9}" value={profile.mobile} onChange={e=>set("mobile",e.target.value)}/></label>
      <label>Email address<input required type="email" maxLength={150} autoComplete="email" value={profile.email} onChange={e=>set("email",e.target.value)}/></label>
      <label>City or town<input required maxLength={80} autoComplete="address-level2" value={profile.city} onChange={e=>set("city",e.target.value)}/></label>
      {select("type","Hair type",HAIR_TYPES)}
      <label>Current hair length<input required type="number" min="0" max={profile.unit==="cm"?300:118} step="any" readOnly={profile.type===HAIR_TYPES[0]} value={profile.length} onChange={e=>set("length",e.target.value)}/></label>
      {select("unit","Length unit",["cm","inches"])}
    </div>:<div className="mc-growth-fields">
      {select("service","Service",STEP_SERVICE)}{select("oil","Oil preference",OIL_CHOICES)}
      <label>Preferred date<input type="date" required min={today().split("T")[0]} value={profile.date} onChange={e=>set("date",e.target.value)}/></label>
      <label>Preferred time (IST)<input type="time" required value={profile.time} onChange={e=>set("time",e.target.value)}/></label>
    </div>}
    {problem&&<p role="alert" className="mc-experience-error">{problem}</p>}
    <div className="mc-experience-actions"><button className="mc-action mc-primary" type="submit">{step===1?"Choose a service":"Review request"} <ArrowRight size={17}/></button>{step===2&&<button className="mc-action mc-outline" type="button" onClick={()=>{setProblem("");setStep(1)}}>Back</button>}</div>
   </form>:<div className="mc-growth-review"><p><strong>{profile.name}</strong> · {profile.city}<br/>{profile.service} · {profile.oil}<br/>{profile.date} · {profile.time} IST</p><p>Your details remain on this device until you choose to share them. This is a request, not a confirmed booking. Open WhatsApp and send the prepared message to the official Mamta Care number if you consent to sharing these details.</p><div className="mc-experience-actions"><a className="mc-action mc-primary" href={chatLink(requestMessage())} target="_blank" rel="noopener noreferrer">Open official WhatsApp <ArrowUpRight size={17}/></a><button className="mc-action mc-outline" type="button" onClick={()=>setStep(2)}>Edit details</button></div></div>}
  </dialog>
 </section>;
}

export function CompleteDonation() {
 return <section className="mc-donor-section mc-head-shave" id="head-shave" aria-labelledby="mc-head-shave-title">
   <div className="mc-head-image"><img src="/registration-guides/headshave.webp" alt="Guidance illustration of a woman freely choosing a complete head shave" loading="lazy"/><small>Illustrative guidance image</small></div>
   <div><p className="mc-experience-eyebrow"><Scissors size={17}/> Complete hair donation</p><h2 id="mc-head-shave-title">A bold new look.<br/>A gift of hope.</h2>
   <p>Thinking of a complete head shave? Tying the hair in small sections before the cut can preserve more usable length. A complete head shave is entirely your choice. You can also donate through a haircut of at least 14 usable inches.</p>
   <div className="mc-experience-actions"><a className="mc-action mc-primary" href="/hair-registration?method=head_shave">Explore a full head shave <ArrowRight size={18}/></a><a className="mc-action mc-outline" href="/hair-registration?method=haircut">Prefer a haircut?</a></div>
   <div className="mc-after-shave"><HeartHandshake size={25}/><div><strong>Already completed your head shave?</strong><p>Explore the Mamta Care Hair Growth Program for a freshly shaved head and personalised care.</p><a href="/hair-growth?after=head-shave" className="mc-text-link">Begin your next chapter <ArrowRight size={16}/></a></div></div>
   </div>
 </section>;
}

function PhotoLengthCheck(){
 const [photo,setPhoto]=useState(null),[url,setUrl]=useState(""),[status,setStatus]=useState(""),[result,setResult]=useState(null);
 const frame=useRef(null),seq=useRef(0);
 useEffect(()=>{if(!photo)return;const next=URL.createObjectURL(photo);setUrl(next);return()=>URL.revokeObjectURL(next)},[photo]);
 useEffect(()=>{
  if(!photo)return;
  const id=++seq.current;
  let disposed=false,started=false;
  const finish=(message,value=null)=>{if(disposed||id!==seq.current)return;setStatus(message);setResult(value);clearTimeout(timer);cleanup()};
  const cleanup=()=>{window.removeEventListener("message",receive);iframe.remove();frame.current=null};
  const fallback=()=>finish("Automatic estimate unavailable for this photo or device. Measure manually or ask the team for guidance.");
  const iframe=document.createElement("iframe");iframe.hidden=true;iframe.title="On-device hair length analysis";iframe.setAttribute("sandbox","allow-scripts");iframe.referrerPolicy="no-referrer";
  async function receive(e){
   if(disposed||e.source!==iframe.contentWindow||!e.data)return;
   if(e.data.ready&&!started){started=true;try{const bitmap=await createImageBitmap(photo);if(disposed||id!==seq.current){bitmap.close();return;}iframe.contentWindow.postMessage({bitmap},"*",[bitmap]);}catch{fallback()}return}
   if(!started)return;
   const {ok,cut,tip,cm}=e.data;
   if(!ok||!Number.isFinite(cm)||cm<1||cm>200||!(cut>0&&tip>cut&&tip<1)){fallback();return;}
   finish("Approximate estimate: "+(cm/2.54).toFixed(1)+" in ("+cm.toFixed(1)+" cm). "+(cm>=40?"Likely eligible by length.":cm<31?"Likely below 14 inches.":"Close to 14 inches; check manually.")+" Exclude split ends and confirm before cutting.",{cut,tip});
  }
  const timer=setTimeout(fallback,25000);
  window.addEventListener("message",receive);iframe.srcdoc=scanFrame;document.body.appendChild(iframe);frame.current=iframe;
  return()=>{disposed=true;clearTimeout(timer);cleanup()};
 },[photo]);
 function choose(e){const file=e.target.files?.[0];e.target.value="";if(!file)return;if(!file.type.startsWith("image/")||file.size>20*1024*1024){setStatus("Choose an image under 20 MB.");return;}setStatus("Checking your photo on this device…");setResult(null);setUrl("");setPhoto(file)}
 return <div className="mc-plan-card"><p className="mc-experience-eyebrow"><Camera size={17}/> Photo check</p><h3>Not sure of the length?</h3><p>Photograph hair from behind, with a pink hair tie at the planned cut and a blank A4 sheet upright beside the hair, with all four edges visible. The scan starts automatically; no face needed.</p><div className="mc-experience-actions"><label className="mc-action mc-outline mc-photo-choice">Take photo<input type="file" accept="image/*" capture="environment" onChange={choose}/></label><label className="mc-action mc-outline mc-photo-choice">Choose photo<input type="file" accept="image/*" onChange={choose}/></label></div><p role="status" aria-live="polite">{status||"Your photo stays on this device unless you choose to share it."}</p>{url&&<><div className="mc-photo-preview"><img alt="Your selected hair photo for local estimation" src={url}/>{result&&<><span className="mc-photo-line" style={{top:result.cut*100+"%"}}>Hair tie</span><span className="mc-photo-line" style={{top:result.tip*100+"%"}}>Hair ends</span></>}</div><button type="button" className="mc-text-link" onClick={()=>{setPhoto(null);setUrl("");setStatus("");setResult(null)}}>Remove photo</button></>}<a className="mc-text-link" href={chatLink("Hello Mamta Care, I need help checking if my hair is long enough to donate.")} target="_blank" rel="noopener noreferrer">Ask the team <ArrowUpRight size={16}/></a></div>
}

export function DonationPlanning(){
 const [length,setLength]=useState(""),[unit,setUnit]=useState("in"),[answer,setAnswer]=useState(""),[pin,setPin]=useState(""),[place,setPlace]=useState(""),[showPin,setShowPin]=useState(false);
 return <section className="mc-donor-section mc-planning" id="plan-donation" aria-labelledby="mc-planning-title">
  <p className="mc-experience-eyebrow">Before you cut</p><h2 id="mc-planning-title">Plan your donation.</h2>
  <div className="mc-planning-grid">
   <form className="mc-plan-card" onSubmit={e=>{e.preventDefault();const inches=Number(length)/(unit==="cm"?2.54:1);setAnswer(inches>=14?"Your measured length meets the 14-inch minimum for haircut donation. Exclude split ends and confirm with the team before cutting.":"This measured length is below the 14-inch haircut minimum. You can wait until it grows longer or ask the team about your options.")}}>
    <p className="mc-experience-eyebrow"><Ruler size={17}/> Measure</p><h3>Is my hair long enough?</h3><p>Measure from the planned hair tie to the healthy ends, excluding split ends and the hair you intend to keep.</p>
    <div className="mc-inline-fields"><label>Usable length<input type="number" step="any" min="0.1" max={unit==="cm"?300:118} required value={length} onChange={e=>{setLength(e.target.value);setAnswer("")}}/></label><label>Unit<select value={unit} onChange={e=>{setUnit(e.target.value);setAnswer("")}}><option value="in">Inches</option><option value="cm">cm</option></select></label></div>
    <button type="submit" className="mc-action mc-primary">Check length <ArrowRight size={17}/></button>{answer&&<p role="status">{answer}</p>}
   </form>
   <PhotoLengthCheck/>
   <form className="mc-plan-card" onSubmit={e=>{e.preventDefault();setShowPin(true)}}>
    <p className="mc-experience-eyebrow"><MapPin size={17}/> Villages · Towns · Cities</p><h3>Check collection near you</h3><p>Donation guidance is available across India. Enter your PIN and locality to request confirmation of local collection. Courier is available nationwide; a doorstep visit must be confirmed.</p>
    <div className="mc-inline-fields"><label>PIN code<input required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} value={pin} onChange={e=>{setPin(e.target.value.replace(/\D/g,""));setShowPin(false)}}/></label><label>Locality<input maxLength={100} required value={place} onChange={e=>{setPlace(e.target.value);setShowPin(false)}}/></label></div><button className="mc-action mc-primary" type="submit">Check my area <ArrowRight size={17}/></button>
    {showPin&&<div role="status"><p>Send your details to our team to confirm availability for {place}, {pin} before arranging a visit.</p><a className="mc-action mc-outline" href={chatLink("Hello Mamta Care, please check hair donation collection availability for PIN "+pin+", locality "+place+".")} target="_blank" rel="noopener noreferrer">Ask Mamta Care <ArrowUpRight size={17}/></a></div>}
   </form>
  </div><div className="mc-planning-end"><CheckCircle2 size={23}/><div><strong>Ready to donate?</strong><p>Register first and keep your official registration ID. Confirm collection or courier arrangements with Mamta Care.</p></div><a className="mc-action mc-primary" href="/hair-registration">Register your hair donation <ArrowRight size={18}/></a></div>
 </section>
}

export function HairGrowthPage(){return <HairGrowthProgram standalone/>}
