import React,{useEffect,useRef,useState} from "react";
import {ArrowRight,ArrowUpRight,ChevronDown,ClipboardCheck,Globe2,HeartHandshake,MapPin,Menu,Scissors,Sprout,Truck,X,Ruler,Camera,ShieldCheck,Users} from "lucide-react";
import {useLocation} from "react-router-dom";
import logo from "./assets/mamta-care-logo.jpeg";
import hero from "./assets/hero-hair-donation-optimized.webp";
import {LanguageChooser} from "./ProductionHome";
import DonorAppreciations from "./DonorAppreciations";
import OccasionWelcome from "./OccasionWelcome";
import {OurWorkShowcase} from "./OurWorkShowcase";
import IndiaCancerContext from "./IndiaCancerContext";
import "./styles/home-experience.css";

const mainLinks=[["Donate Hair","/hair-registration"],["Free Wig","/wig-assistance-preview-v7.html"],["My Donation","/track-your-hair-donation"],["Our Work","/work"]];
const moreLinks=[["How to donate","/hair-donation"],["Head shave donation","/hair-registration?method=head_shave"],["Check hair length & location","/plan-your-donation"],["Courier my hair","/courier-my-hair"],["Hair Growth Program","/hair-growth"],["About Mamta Care","/about"],["Official documents","/official-documents"],["Volunteer","/join-volunteer"],["Language guides","/languages"],["Contact us","/contact"]];
export function SiteHeader({trackingUrl="/track-your-hair-donation"}){
 const [open,setOpen]=useState(false);
 const explore=useRef(null),header=useRef(null),menuButton=useRef(null);
 const location=useLocation();
 useEffect(()=>{setOpen(false);if(explore.current)explore.current.open=false},[location.pathname]);
 useEffect(()=>{
  const close=e=>{if(!header.current?.contains(e.target)){setOpen(false);if(explore.current)explore.current.open=false}};
  const escape=e=>{if(e.key==="Escape"){if(explore.current?.open){explore.current.open=false;explore.current.querySelector("summary")?.focus()}else if(open){setOpen(false);menuButton.current?.focus()}}};
  document.addEventListener("pointerdown",close);document.addEventListener("keydown",escape);
  return()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",escape)};
 },[open]);
 return <header className="mc-site-header" ref={header}>
  <div className="mc-site-nav">
   <a className="mc-header-brand" href="/" aria-label="Mamta Care Charitable Trust home"><div className="mc-brand-mark"><img src={logo} alt="Official Mamta Care logo"/></div><span>Mamta Care<small>Charitable Trust</small></span></a>
   <nav id="primary-navigation" aria-label="Main navigation" className={open?"mc-nav-links is-open":"mc-nav-links"}>
    {mainLinks.map(([label,url])=><a key={url} href={label==="My Donation"?trackingUrl:url}>{label}</a>)}
    <details ref={explore} className="mc-nav-explore"><summary>Explore <ChevronDown size={15}/></summary><div className="mc-nav-dropdown">{moreLinks.map(([label,url])=><a key={url} href={url}>{label}</a>)}</div></details>
    <a className="mc-header-support" href="/donate">Support Our Work</a>
   </nav>
   <LanguageChooser/>
   <button ref={menuButton} className="mc-menu-toggle" type="button" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} aria-controls="primary-navigation" onClick={()=>setOpen(v=>!v)}>{open?<X size={24}/>:<Menu size={24}/>}</button>
  </div>
 </header>;
}
const tools=[
 {Icon:Ruler,title:"Check hair length",note:"Measure before you cut",href:"/plan-your-donation?tool=length"},
 {Icon:Camera,title:"Check a photo",note:"Approximate hair length",href:"/plan-your-donation?tool=photo"},
 {Icon:MapPin,title:"Check city or PIN",note:"Collection or courier",href:"/plan-your-donation?tool=collection"},
 {Icon:ClipboardCheck,title:"Track my donation",note:"Portal & certificate",href:"/track-your-hair-donation"}
];
export default function HomeExperience(){
 return <div className="mc-simple-home">
  <section className="mc-home-hero" aria-labelledby="mc-home-title">
   <div className="mc-home-intro">
    <p className="mc-home-kicker">Women-led · Mamta Care Charitable Trust</p>
    <h1 id="mc-home-title">Donate hair.<br/><em>Give comfort.</em></h1>
    <p className="mc-home-lead">Your hair can help make a wig for someone facing cancer. Donate from anywhere in India by courier, or request local doorstep collection where available.</p>
    <div className="mc-home-actions"><a className="mc-home-button warm" href="/hair-registration">Donate Your Hair <ArrowRight size={19}/></a><a className="mc-home-button light-outline" href="/wig-assistance-preview-v7.html">Request Free Wig <ArrowUpRight size={18}/></a></div>
    <a href="/plan-your-donation?tool=collection" className="mc-home-hero-link">Check collection availability <ArrowRight size={16}/></a>
   </div>
   <div className="mc-home-photo"><img src={hero} alt="Illustration showing a hair donation at a salon" fetchPriority="high" decoding="async"/><span><Scissors size={15}/> Haircut · 14 usable inches or more</span></div>
  </section>
  <div id="mcct-public-impact-feature" className="mc-home-impact mc-home-impact-feature" data-purpose="featured-public-impact"/>
  <section className="mc-home-tools" id="plan-donation" aria-label="Donation planning and tracking">
    {tools.map(({Icon,title,note,href})=><a key={href} href={href}><Icon size={23} strokeWidth={1.8}/><div><strong>{title}</strong><small>{note}</small></div><ArrowUpRight size={17} className="mc-tool-arrow"/></a>)}
  </section>
  <div className="mc-home-coverage" id="locations"><Globe2 size={21}/><span><strong>Across India</strong> · Search your city or PIN to plan local arrangements.</span><div><a href="/hair-donation/hyderabad">Hyderabad &amp; Secunderabad</a><span aria-hidden="true"> · </span><a lang="te" href="/te/hair-donation/hyderabad">తెలుగు</a></div></div>
  <OccasionWelcome registrationUrl="/hair-registration" nonBlocking/>
  <OurWorkShowcase/>
  <IndiaCancerContext/>
  <div id="mcct-weekly-website-anchor" className="mc-home-impact" data-purpose="public-impact-content"/>
  <section className="mc-home-section" id="head-shave" aria-labelledby="mc-method-title">
   <div className="mc-home-section-heading"><div><h2 id="mc-method-title">Your hair, your choice.</h2><p>Register before cutting. Choose the donation method that feels right for you.</p></div><a className="mc-home-text-link" href="/hair-donation">Donation guide <ArrowRight size={16}/></a></div>
   <div className="mc-home-methods">
    <article><img src="/registration-guides/haircut-approved.webp" alt="Haircut donation guidance illustration" loading="lazy"/><div><h3>Haircut donation</h3><p>Donate at least 14 usable inches, excluding split ends.</p><a href="/hair-registration?method=haircut">Register a haircut <ArrowRight size={17}/></a></div></article>
    <article><img src="/registration-guides/headshave.webp" alt="Voluntary head shave guidance illustration" loading="lazy"/><div><h3>Complete head shave</h3><p>Donate through a full head shave, entirely by your choice. Confirm eligibility before cutting.</p><a href="/hair-registration?method=head_shave">Register a head shave <ArrowRight size={17}/></a></div></article>
   </div>
   <div className="mc-home-growth" id="hair-growth"><Sprout size={28}/><div><h3>Already completed your head shave?</h3><p>Explore the Hair Growth Program, including doorstep scalp care and relaxation.</p></div><a className="mc-home-text-link" href="/hair-growth?after=head-shave">Explore the program <ArrowRight size={17}/></a></div>
  </section>
  <section className="mc-home-section mc-home-follow" aria-labelledby="mc-follow-title">
    <div><h2 id="mc-follow-title">From your hair to someone’s wig.</h2><p>Register, arrange collection or courier, and follow the journey of your donation.</p></div>
    <div className="mc-home-follow-links"><a href="/donation-journey"><Scissors size={19}/> Follow the donation journey <ArrowUpRight size={16}/></a><a href="/courier-my-hair"><Truck size={19}/> Courier my hair <ArrowUpRight size={16}/></a></div>
  </section>
  <div id="stories"><DonorAppreciations/></div>
  <section className="mc-home-section mc-home-community" aria-labelledby="mc-community-title">
   <div className="mc-home-section-heading"><div><h2 id="mc-community-title">Together, we can do more.</h2><p>Get involved in Mamta Care's work nationwide.</p></div><a className="mc-home-text-link" href="/work">Our work <ArrowRight size={16}/></a></div>
   <div className="mc-home-community-links">
    <a href="/donate"><HeartHandshake size={23}/><div><strong>Support our work</strong><small>Help our charitable initiatives</small></div><ArrowUpRight size={16}/></a>
    <a href="/join-volunteer"><Users size={23}/><div><strong>Volunteer with us</strong><small>Help donors in your community</small></div><ArrowUpRight size={16}/></a>
    <a href="/go-green"><Sprout size={23}/><div><strong>Go Green</strong><small>Explore our community projects</small></div><ArrowUpRight size={16}/></a>
   </div>
  </section>
  <div className="mc-home-trust" id="documents"><ShieldCheck size={23}/><span><strong>Mamta Care Charitable Trust</strong> · Learn about our official registration and documents.</span><a href="/official-documents">Official documents <ArrowUpRight size={16}/></a></div>
 </div>
}
