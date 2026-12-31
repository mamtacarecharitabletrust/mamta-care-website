import React from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,useLocation} from 'react-router-dom';
import App from './App';
import WebsiteUpdatesEmbed from './WebsiteUpdatesEmbed';
import './styles/website-updates.css';
import './styles/global.css';
import './styles/production-home.css';
const origin = 'https://mamta-care-website.vercel.app';
const pages = {
  '/': ['Hair Donation in India for Cancer Patients | Mamta Care Charitable Trust', 'Mamta Care Charitable Trust is a women-led NGO helping donors across India donate hair for wigs for cancer patients. Register online, arrange collection or courier, and track your donation.'],
  '/languages': ['Choose Your Language | Mamta Care Charitable Trust', 'Read Mamta Care’s hair donation guidance in Indian languages.'],
  '/about': ['About Mamta Care Charitable Trust | Hair Donation NGO India', 'Learn about Mamta Care Charitable Trust, its mission and support for people affected by cancer.'],
  '/hair-donation': ['How to Donate Hair for Cancer Patients | Mamta Care', 'Learn how to donate hair through Mamta Care, including the 14-inch requirement, haircut or head shave, doorstep collection and courier options across India.'],
  '/plan-your-donation': ['Check Hair Length and PIN Code | Mamta Care', 'Check usable hair length, estimate length from a photo or find your Indian PIN code before registering a hair donation.'],
  '/donation-journey': ['Follow the Hair Donation Journey | Mamta Care', 'Explore registration, collection or courier, wig fabrication and free wig support through Mamta Care.'],
  '/hair-growth': ['Hair Growth Program | Mamta Care Charitable Trust', 'Explore Mamta Care’s Hair Growth Program and request a personalised doorstep wellness visit.'],
  '/hair-registration': ['Hair Donation Registration | Mamta Care Charitable Trust', 'Register your hair donation with Mamta Care and follow the donation instructions.'],
  '/wig-making-process': ['How Donated Hair Becomes Wigs | Mamta Care', 'Learn how donated hair is prepared for wig making through Mamta Care Charitable Trust.'],
  '/official-documents': ['Official Trust Documents | Mamta Care Charitable Trust', 'View the official documents of Mamta Care Charitable Trust.'],
  '/contact': ['Contact Mamta Care Charitable Trust | Hair Donation India', 'Contact Mamta Care for hair donation, collection arrangements and donation-related enquiries across India.'],
  '/work': ['Our Work | Mamta Care Charitable Trust', 'Explore Mamta Care Charitable Trust’s charitable work and community initiatives.'],
  '/go-green': ['Go Green | Mamta Care Charitable Trust', 'Learn about Mamta Care’s environmental initiatives.'],
  '/volunteer': ['Volunteer | Mamta Care Charitable Trust', 'Learn about volunteer opportunities with Mamta Care.'],
  '/donate': ['Support Our Work | Mamta Care Charitable Trust', 'Learn how to support the charitable work of Mamta Care.']
};
function SearchMetadata() {
  const {pathname} = useLocation();
  React.useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/';
    const page = pages[path];
    const old = document.querySelector('link[data-mc-seo="canonical"]');
    if (!page) {
      old?.remove();
      document.title = 'Mamta Care Charitable Trust';
      return;
    }
    document.title = page[0];
    document.querySelector('meta[name="description"]')?.setAttribute('content', page[1]);
    const canonical = old || document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = origin + path;
    canonical.dataset.mcSeo = 'canonical';
    if (!old) document.head.appendChild(canonical);
  }, [pathname]);
  return null;
}
createRoot(document.getElementById('root')).render(<BrowserRouter><SearchMetadata/><App/><WebsiteUpdatesEmbed/></BrowserRouter>);
