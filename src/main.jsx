import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import HairDonationRegistration from './HairDonationRegistration';
import './styles/global.css';

// Isolated preview entry. The live form and its backend remain untouched.
// Navigate out of this independent app with a full page load.
const website = 'https://mamta-care-website.vercel.app';
document.title = 'Mamta Care registration isolation preview';
const robots = document.querySelector('meta[name="robots"]') || document.createElement('meta');
robots.name = 'robots'; robots.content = 'noindex, nofollow';
if (!robots.isConnected) document.head.appendChild(robots);
document.addEventListener('click', (event) => {
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!anchor || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin === window.location.origin && url.pathname !== '/hair-registration') {
    event.preventDefault(); event.stopPropagation();
    window.location.assign(website + url.pathname + url.search + url.hash);
  }
}, true);
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <div role="status" style={{padding:'12px',textAlign:'center',background:'#fff4d6',color:'#222'}}>
      Isolated registration preview — use fictional test information only. No donor submissions or remote photo checks.
    </div>
    <HairDonationRegistration />
  </BrowserRouter>
);
