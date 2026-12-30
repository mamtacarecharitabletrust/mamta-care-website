import React, {useEffect, useState} from "react";
import {ArrowRight, ArrowUpRight, Scissors, PackageCheck, Truck, HeartHandshake, Globe2, Ruler} from "lucide-react";
import hero from "./assets/hero-hair-donation-optimized.webp";
const hairPhoto="/registration-guides/haircut-approved.webp";
import fabrication from "./assets/33.jpg.jpeg";
import wig from "./assets/wig-support.png";
import TrustNotice from "./TrustNotice";
import {languages, languagePath} from "./data/languages.mjs";

export function LanguageChooser() {
  const [preferred, setPreferred] = useState("en");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("mc-guide-language");
      if (languages.some(l => l.code === saved)) setPreferred(saved);
    } catch {}
  }, []);
  return <label className="mc-language-select">
    <Globe2 size={20} aria-hidden="true"/>
    <span className="mc-visually-hidden">Choose language for hair donation guidance</span>
    <select value={preferred} onChange={e => {
      const code = e.target.value;
      setPreferred(code);
      try {localStorage.setItem("mc-guide-language", code);} catch {}
      window.location.assign(languagePath(code));
    }} aria-label="Hair donation guide language">
      {languages.map(l => <option key={l.code} value={l.code}>{l.name}{l.review ? " *" : ""}</option>)}
    </select>
    <a href={languagePath(preferred)} aria-label="Open selected language guide"><ArrowUpRight size={18}/></a>
  </label>;
}

export function ProductionHero() {
  return <section className="cinematic-hero mc-production-hero" aria-labelledby="mc-hero-title">
    <div className="mc-hero-grid">
      <div className="mc-hero-content">
        <p className="mc-hero-eyebrow"><span/> MAMTA CARE CHARITABLE TRUST</p>
        <h1 id="mc-hero-title">Donate hair.<br/><em>Give hope.</em></h1>
        <p className="mc-hero-description">Your haircut can help make a wig for someone experiencing hair loss during cancer treatment. Give with care, dignity and confidence — from anywhere in India by courier, with local collection where confirmed.</p>
        <div className="mc-major-actions">
          <a className="mc-action mc-primary" href="/hair-registration">Donate Your Hair <ArrowRight size={20}/></a>
          <a className="mc-action mc-outline" href="/wig-assistance-preview-v7.html">Request Free Wig <ArrowUpRight size={18}/></a>
          <a className="mc-action mc-support" href="/donate">Support Our Work <HeartHandshake size={20}/></a>
        </div>
        <div className="mc-shortcuts">
          <a href="/track-your-hair-donation">My donor portal &amp; tracking</a>
          <a href="/courier-my-hair">Courier my hair</a>
          <a href="/hair-donation/india">Donation guide</a>
          <a href="#plan-donation">Check length &amp; collection</a>
          <a href="#hair-growth">Hair Growth Program</a>
        </div>
        <div className="mc-regional-focus">
          <Globe2 size={20} aria-hidden="true"/>
          <div><strong>Hyderabad &amp; Secunderabad</strong><br/><a href="/hair-donation/hyderabad">Local donation guide</a> · <a href="/te/hair-donation/hyderabad" lang="te">తెలుగు</a></div>
        </div>
      </div>
      <div className="mc-hero-visual">
        <img src={hero} alt="Illustration of a compassionate hair donation" fetchPriority="high" decoding="async"/>
        <div className="mc-hero-card">
          <Ruler size={25} aria-hidden="true"/><div><strong>14 inches</strong><span>Minimum usable length for haircut donation, excluding split ends.</span></div>
        </div>
      </div>
    </div>
    <div className="mc-hero-trust"><TrustNotice/></div>
  </section>;
}

const stages=[
  {title:"Register & prepare",text:"Register before cutting and keep your official registration ID. Confirm at least 14 usable inches for a haircut donation; exclude split ends. A full head shave is entirely voluntary.",image:hairPhoto,Icon:Scissors,link:"/hair-registration",action:"Start registration"},
  {title:"Collection or courier",text:"Ask the team about local availability, or send clean, dry, securely tied hair by courier using the confirmed address. Keep your courier tracking number.",Icon:Truck,link:"/courier-my-hair",action:"Record courier details"},
  {title:"Wig fabrication",text:"Donated hair is received, sorted, prepared and used in wig making. The Trust records available milestones; actual progress and timing can vary.",image:fabrication,Icon:PackageCheck,link:"/wig-making-process",action:"Explore wig making"},
  {title:"Wig support",text:"Mamta Care provides wigs free of cost to eligible cancer patients. Apply through the official wig assistance application.",image:wig,Icon:HeartHandshake,link:"/wig-assistance-preview-v7.html",action:"Request free wig"},
];
export function PublicJourney() {
  const [selected,setSelected]=useState(0);
  const s=stages[selected];
  return <section className="mc-public-journey" aria-labelledby="mc-journey-title">
    <div className="mc-journey-heading"><p className="mc-hero-eyebrow">FROM DONATION TO WIG</p><h2 id="mc-journey-title">Follow the journey of donated hair.</h2><p>Explore how the donation process works. To see your personal record, use the secure donation tracker.</p></div>
    <div className="mc-journey-buttons" role="group" aria-label="Donation process stages">
      {stages.map(({title,Icon},i)=><button key={title} type="button" aria-pressed={selected===i} onClick={()=>setSelected(i)}><Icon size={23} aria-hidden="true"/><span>{title}</span><small>{String(i+1).padStart(2,"0")}</small></button>)}
    </div>
    <div className="mc-journey-detail" aria-live="polite">
      <div className="mc-journey-visual">{s.image ? <img src={s.image} alt={s.title==="Wig support"?"Illustration of wig support":s.title==="Wig fabrication"?"Hair preparation for wig making":"Hair donation guidance"} loading="lazy" decoding="async"/>:<s.Icon size={105} strokeWidth={1.25} aria-hidden="true"/>}</div>
      <div><h3>{s.title}</h3><p>{s.text}</p><a className="mc-action mc-primary" href={s.link}>{s.action}<ArrowRight size={18}/></a></div>
    </div>
    <a className="mc-journey-track" href="/track-your-hair-donation">Track your own donation <ArrowUpRight size={18}/></a>
  </section>;
}
