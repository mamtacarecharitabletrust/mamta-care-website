import React from "react";
import {ArrowRight,ArrowUpRight,HeartHandshake,Sprout,Users} from "lucide-react";
import wig from "./assets/wig-support.png";
import community1 from "./assets/IMG-20260928-WA0013.jpg.jpeg";
import community2 from "./assets/IMG-20260928-WA0015.jpg.jpeg";
import plantation1 from "./assets/IMG-20260928-WA0018.jpg.jpeg";
import plantation2 from "./assets/IMG-20260928-WA0012.jpg.jpeg";
import plantation3 from "./assets/IMG-20260928-WA0019.jpg.jpeg";
import "./styles/our-work-showcase.css";

export function OurWorkShowcase(){
 return <section className="mc-home-section mc-work-showcase" id="our-work" aria-labelledby="mc-work-title">
  <div className="mc-home-section-heading"><div><h2 id="mc-work-title">Our work, in action.</h2><p>From hair donation and wig support to humanitarian care and a greener tomorrow.</p></div><a className="mc-home-text-link" href="/work">Explore our work <ArrowRight size={16}/></a></div>
  <div className="mc-work-cards">
   <article><figure className="mc-work-image"><img src={wig} alt="Illustration of a Mamta Care wig fitting" loading="lazy" decoding="async"/><figcaption>Illustration</figcaption></figure><div><h3>Hair donation &amp; free wigs</h3><p>Helping people facing hair loss during cancer treatment with wigs made from donated hair.</p><a href="/wig-making-process">How donated hair becomes wigs <ArrowRight size={16}/></a></div></article>
   <article><figure className="mc-work-image"><img src={community1} alt="Previously published Mamta Care community outreach group photograph" loading="lazy" decoding="async"/></figure><div><h3>Community &amp; humanitarian care</h3><p>Supporting people and families through practical assistance and compassionate community action.</p><a href="/work#community-care">See our community work <ArrowRight size={16}/></a></div></article>
   <article><figure className="mc-work-image"><img className="mc-work-tree-image" src={plantation1} alt="Mamta Care Go Green plantation activity" loading="lazy" decoding="async"/></figure><div><h3>Go Green Challenge</h3><p>Planting trees, caring for our environment and encouraging communities to take part.</p><a href="/go-green">Explore Go Green <ArrowRight size={16}/></a></div></article>
  </div>
 </section>
}

export function OurWorkPage(){
 return <div className="mc-simple-home mc-work-page">
  <section className="mc-work-page-intro"><div><a href="/" className="mc-work-back">Home</a><h1>Compassion in action.</h1><p>Mamta Care Charitable Trust brings together hair donors, volunteers and communities to help people facing cancer and to contribute to a kinder, greener world.</p><a className="mc-home-button warm" href="/donate">Support our work <ArrowRight size={18}/></a></div><img src={community2} alt="Mamta Care's previously published community activity photograph" fetchPriority="high" decoding="async"/></section>
  <OurWorkShowcase/>
  <section className="mc-home-section mc-work-story" id="community-care">
    <div><h2>Community &amp; humanitarian support</h2><p>Our work includes compassionate community assistance and support for people and families with healthcare-related needs. We welcome volunteers who want to contribute time and skills.</p><a className="mc-home-text-link" href="/join-volunteer">Volunteer with Mamta Care <ArrowRight size={16}/></a></div>
    <div className="mc-work-duo"><img src={community1} alt="Community outreach activity" loading="lazy"/><img src={community2} alt="Mamta Care community support activity" loading="lazy"/></div>
  </section>
  <section className="mc-home-section mc-work-green" id="go-green">
    <div className="mc-home-section-heading"><div><h2>Go Green. Grow together.</h2><p>Real moments from Mamta Care’s existing plantation initiative.</p></div><a className="mc-home-text-link" href="/go-green">Go Green Challenge <ArrowRight size={16}/></a></div>
    <div className="mc-work-plantation">
     <figure><img src={plantation1} alt="Planting a sapling" loading="lazy"/><figcaption>Planting with purpose</figcaption></figure>
     <figure><img src={plantation2} alt="Caring for a young sapling" loading="lazy"/><figcaption>Caring for our environment</figcaption></figure>
     <figure><img src={plantation3} alt="Community plantation activity" loading="lazy"/><figcaption>Growing a greener tomorrow</figcaption></figure>
    </div>
  </section>
  <section className="mc-home-section mc-home-community">
   <div className="mc-home-community-links"><a href="/wig-assistance-preview-v7.html"><HeartHandshake size={23}/><div><strong>Request a free wig</strong><small>Apply for cancer patient assistance</small></div><ArrowUpRight size={16}/></a><a href="/join-volunteer"><Users size={23}/><div><strong>Volunteer with us</strong><small>Take part in our work</small></div><ArrowUpRight size={16}/></a><a href="/go-green"><Sprout size={23}/><div><strong>Join Go Green</strong><small>Explore our plantation initiative</small></div><ArrowUpRight size={16}/></a></div>
  </section>
 </div>
}
