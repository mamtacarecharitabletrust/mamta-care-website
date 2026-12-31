import React,{useEffect,useRef,useState} from "react";
import {ArrowRight,ArrowUpRight,CheckCircle2,HeartHandshake,Ruler,Scissors,Sparkles,Sprout,Camera,MapPin} from "lucide-react";
import PostalCollection from "./PostalCollection";
import {useSearchParams} from "react-router-dom";
import HairPhotoMeasurement from "./HairPhotoMeasurement";
import {evaluateManualLength,showLength} from "./data/hair-measurement.mjs";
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

export function DonationPlanning(){
 const [params,setParams]=useSearchParams();
 const choices=[{id:"length",label:"Measure hair",Icon:Ruler},{id:"photo",label:"Check a photo",Icon:Camera},{id:"collection",label:"City or PIN",Icon:MapPin}];
 const tool=choices.some(c=>c.id===params.get("tool"))?params.get("tool"):"length";
 const [length,setLength]=useState(""),[unit,setUnit]=useState("in"),[checked,setChecked]=useState(false);
 const answer=evaluateManualLength(length,unit);
 function changeUnit(next){
  if(answer)setLength(String(Number((next==="cm"?answer.cm:answer.inches).toFixed(8))));
  setUnit(next);setChecked(false);
 }
 const message=answer?"Hello Mamta Care, I measured "+showLength(answer.inches)+" inches ("+showLength(answer.cm)+" cm) of usable hair. Can you help me understand my donation options before cutting?":"";
 return <section className="mc-donor-section mc-planning mc-planning-single" id="plan-donation" aria-labelledby="mc-planning-title">
  <a className="mc-text-link" href="/">← Home</a><h1 id="mc-planning-title">Plan your donation.</h1><p>Choose the check you need before registering.</p>
  <div className="mc-planner-tabs" role="group" aria-label="Choose donation planning tool">{choices.map(({id,label,Icon})=><button key={id} type="button" aria-pressed={tool===id} onClick={()=>setParams({tool:id})}><Icon size={19}/>{label}</button>)}</div>
  <div className="mc-planning-grid mc-planning-restored">
   <div hidden={tool!=="length"}><form className="mc-plan-card" onSubmit={e=>{e.preventDefault();setChecked(true)}}>
    <p className="mc-experience-eyebrow"><Ruler size={17}/> Measure</p><h3>Is my hair long enough?</h3><p>Measure from the planned hair tie or cutting point to the healthy ends, excluding split ends and the hair you intend to keep.</p>
    <div className="mc-inline-fields"><label>Usable length<input type="number" step="any" min="0.1" max={unit==="cm"?300:118.1103} required inputMode="decimal" value={length} onChange={e=>{setLength(e.target.value);setChecked(false)}} placeholder={unit==="cm"?"35.56":"14"}/></label><label>Unit<select value={unit} onChange={e=>changeUnit(e.target.value)}><option value="in">Inches</option><option value="cm">cm</option></select></label></div>
    <button type="submit" className="mc-action mc-primary">Check length <ArrowRight size={17}/></button>
    {answer&&<div className={"mc-length-result"+(answer.eligible?" is-eligible":"")} role="status" aria-live="polite"><small>{answer.eligible?"Meets the haircut length requirement":"Below the haircut length requirement"}</small><strong>{showLength(answer.inches)} in <span>= {showLength(answer.cm)} cm</span></strong><div className="mc-length-progress" role="progressbar" aria-label="Progress toward 14 usable inches" aria-valuemin={0} aria-valuemax={14} aria-valuenow={Math.min(14,answer.inches)}><span style={{width:Math.min(100,answer.inches/14*100)+"%"}}/></div><p>{answer.eligible?"Your measured usable length meets the 14-inch (35.56 cm) minimum for a haircut donation. Register before cutting.":"You are "+showLength(answer.shortfallIn)+" in ("+showLength(answer.shortfallCm)+" cm) short of the 14-inch minimum for haircut donation. Contact Mamta Care to review your options before cutting. A complete head shave is a separate, entirely voluntary donation option; confirm eligibility with our team."}</p><div className="mc-experience-actions">{answer.eligible?<a className="mc-action mc-primary" href="/hair-registration?method=haircut">Register your hair donation <ArrowRight size={17}/></a>:<a className="mc-action mc-outline" href={chatLink(message)} target="_blank" rel="noopener noreferrer">Ask Mamta Care to review <ArrowUpRight size={17}/></a>}</div></div>}
    {checked&&!answer&&<p role="alert">Enter a valid usable hair length.</p>}
   </form></div>
   <div hidden={tool!=="photo"}><HairPhotoMeasurement/></div>
   <div hidden={tool!=="collection"}><PostalCollection/></div>
  </div>{tool!=="collection"&&<div className="mc-planning-end"><CheckCircle2 size={23}/><div><strong>Ready to donate?</strong><p>Register first and keep your official registration ID. Confirm collection or courier arrangements with Mamta Care.</p></div><a className="mc-action mc-primary" href="/hair-registration">Register your hair donation <ArrowRight size={18}/></a></div>}
 </section>
}

export function HairGrowthPage(){return <HairGrowthProgram standalone/>}
