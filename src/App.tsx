import { useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import './portrait-cover.css';
import { GREETINGS } from '../lib/greeting.mjs';
import { languageFromPreferences, languageUrl } from './language';
import { invitationPhrases, weddingRibbon } from './invitationPhrases';
const LANGUAGE_NAMES: Record<string,string> = {en:'English',hi:'Hindi · हिन्दी',bn:'Bengali · বাংলা',as:'Assamese · অসমীয়া',gu:'Gujarati · ગુજરાતી',mr:'Marathi · मराठी',kok:'Konkani · कोंकणी',kn:'Kannada · ಕನ್ನಡ',ml:'Malayalam · മലയാളം',ta:'Tamil · தமிழ்',te:'Telugu · తెలుగు',or:'Odia · ଓଡ଼ିଆ',pa:'Punjabi · ਪੰਜਾਬੀ',ne:'Nepali · नेपाली',mni:'Manipuri · ꯃꯤꯇꯩꯂꯣꯟ',lus:'Mizo',ur:'Urdu · اردو',es:'Spanish · Español',tr:'Turkish · Türkçe',el:'Greek · Ελληνικά'};
import type { ReactNode } from 'react';
import { PLACES, RECEPTION } from './travel';
const receptionEnds = Date.parse('2026-12-03T00:00:00+05:30');

function Band() { return <div className="folk-band" aria-hidden="true"/>; }
function Arrow() { return <span aria-hidden="true">↗</span>; }
function OutLink({href,children,className=''}:{href:string;children:ReactNode;className?:string}) { return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<Arrow/></a>; }
function Celebration({greeting}: {greeting: ReturnType<typeof useLocalInvitation>}) {
 const venue = PLACES.wedding;
 const mapQuery = new URLSearchParams({api: '1', query: `${venue.title}, ${venue.address}`});
 return <section className="celebration-section" id="celebrations" aria-labelledby="celebration-title">
  <header className="celebration-intro">
   <p className="eyebrow">01 / THE CELEBRATIONS</p>
   <h2 id="celebration-title"><span>Two homes.</span>{' '}<em>One wedding.</em></h2>
  </header>
  <figure className="celebration-art">
   <div className="celebration-portraits">
    <div className="portrait bride-portrait" role="img" aria-label="Madhubani illustration of Payal"/>
    <div className="portrait groom-portrait" role="img" aria-label="Madhubani illustration of Venus"/>
   </div>
   <figcaption className="portrait-caption">
    <svg viewBox="-18 -18 36 36" width="52" height="52" aria-hidden="true" focusable="false">
     <path d="M-13 0h26M0-13v26M0-13h13M13 0v13M0 13h-13M-13 0v-13"
      fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"/>
     <g fill="currentColor">
      <circle cx="-7" cy="-7" r="1.9"/>
      <circle cx="7" cy="-7" r="1.9"/>
      <circle cx="-7" cy="7" r="1.9"/>
      <circle cx="7" cy="7" r="1.9"/>
     </g>
    </svg>
    <span lang={greeting.lang} dir={greeting.dir}>{invitationPhrases(greeting.lang).together}</span>
   </figcaption>
  </figure>
  <div className="celebration-details">
   <time dateTime="2026-11-30">30 November 2026</time>
   <h3>
    <OutLink className="celebration-map" href={`https://www.google.com/maps/search/?${mapQuery}`}>
     {venue.title}, {venue.city}{' '}
    </OutLink>
   </h3>
  </div>
 </section>;
}
function useLocalInvitation() {
 const [greeting,setGreeting]=useState({lang:'en',text:'Wedding celebration',dir:'ltr',groom:'Venus',bride:'Payal',invitation:'With love, you’re invited'});
 useEffect(()=>{
  const controller=new AbortController();
  const timeout=window.setTimeout(()=>controller.abort(),4000);
  fetch('/api/greeting',{signal:controller.signal,cache:'no-store'})
   .then(response=>response.ok?response.json():null)
   .then(value=>{if(!controller.signal.aborted&&value&&typeof value.lang==='string'&&['text','groom','bride','invitation'].every(key=>typeof value[key]==='string'&&value[key].length>0&&value[key].length<120)) setGreeting({lang:value.lang,text:value.text,groom:value.groom,bride:value.bride,invitation:value.invitation,dir:value.dir==='rtl'?'rtl':'ltr'});})
   .catch(()=>{/* Keep English if location is unavailable. */})
   .finally(()=>window.clearTimeout(timeout));
  return()=>{controller.abort();window.clearTimeout(timeout);};
 },[]);
 return greeting;
}
function Hero({greeting, showReception}: {greeting: ReturnType<typeof useLocalInvitation>; showReception: boolean}) {
 return <section className="portrait-cover" aria-labelledby="couple-names">
  <img className="portrait-cover-photo" src="/wedding-portrait.jpg" srcSet="/wedding-portrait-small.jpg 900w, /wedding-portrait.jpg 1800w"
   sizes="(max-width:640px) 150vw, 100vw" width="1800" height="1200" alt="Payal and Venus together in warm evening light" fetchPriority="high"/>
  <div className="portrait-cover-wash" aria-hidden="true"/>
  <header className="portrait-cover-nav">
   <p>Married in Bihar</p>
   <nav aria-label="Main navigation">
    <a href="#celebrations">The wedding <span aria-hidden="true">↘</span></a>
    {showReception && <a href="#travel">Reception <span aria-hidden="true">↘</span></a>}
    <a className="portrait-cover-gallery" href="/photos/"><span className="portrait-gallery-icon" aria-hidden="true"/>Photos</a>
   </nav>
  </header>
  <div className="portrait-cover-names">
   <time dateTime="2026-11-30">30 November 2026</time>
   <h1 id="couple-names" lang={greeting.lang} className={greeting.bride === 'Payal' && greeting.groom === 'Venus' ? undefined : 'portrait-regional-names'}>
    <bdi dir={greeting.dir}>{greeting.bride}</bdi>{' '}<i lang="en">&amp;</i>{' '}<bdi dir={greeting.dir}>{greeting.groom}</bdi>
   </h1>
  </div>
  <a className="portrait-cover-next" href="/photos/"><span aria-hidden="true">→</span> View wedding photos</a>
 </section>;
}
function ThankYou({greeting}: {greeting: ReturnType<typeof useLocalInvitation>}) {
 return <section className="portrait-welcome" id="invitation" aria-labelledby="invitation-title">
  <div className="portrait-welcome-copy">
   <p className="eyebrow" lang={greeting.lang} dir={greeting.dir}>{greeting.text}</p>
   <h2 id="invitation-title">Thank <em>you.</em></h2>
   <p>We’re married! Thank you for celebrating with us and for sending your love from afar.</p>
  </div>
  <figure className="portrait-welcome-art">
   <img src="/mithila-celebration-960.webp" srcSet="/mithila-celebration-640.webp 640w, /mithila-celebration-960.webp 960w"
    sizes="(max-width:680px) 86vw, 580px" width="960" height="640" alt="Madhubani peacocks, fish and lotus flowers" loading="lazy"/>
  </figure>
  <a className="portrait-welcome-link" href="/photos/">Browse the photos <span aria-hidden="true">→</span></a>
 </section>;
}
function Reception() {
 const venue = PLACES.begusarai;
 const mapQuery = new URLSearchParams({api: '1', query: venue.address});
 return <section className="reception-note" id="travel" aria-labelledby="reception-title">
  <div>
   <p className="eyebrow"><time dateTime="2026-12-02">{RECEPTION.date}</time> · 6:00 p.m. IST onwards</p>
   <h2 id="reception-title">The reception</h2>
  </div>
  <div>
   <p>{venue.title}</p>
   <address>{venue.address}</address>
   <OutLink href={`https://www.google.com/maps/search/?${mapQuery}`}>Get directions</OutLink>
  </div>
 </section>;
}

function Ribbon({greeting}: {greeting: ReturnType<typeof useLocalInvitation>}) {
 const [paused,setPaused] = useState(false);
 const blessing = weddingRibbon(greeting.lang);
 const inscription = <>
  <span className="ribbon-names">Payal &amp; Venus</span>
  <b className="ribbon-flower" aria-hidden="true">✳</b>
  <time className="ribbon-date" dateTime="2026-11-30">30 November 2026</time>
  <b className="ribbon-flower" aria-hidden="true">✳</b>
  <span className="ribbon-blessing" lang={blessing.lang} dir={blessing.dir}>{blessing.text}</span>
  <b className="ribbon-flower" aria-hidden="true">✳</b>
 </>;
 return <div className="wedding-ribbon" data-paused={paused}>
  <div className="ribbon-static sr-only">{inscription}</div>
  <div className="ribbon-window" aria-hidden="true">
   <div className="ribbon-track">
    {[0,1].map(run=><div className="ribbon-run" key={run}>
     {[0,1,2,3].map(index=><div className="ribbon-inscription" key={index}>{inscription}</div>)}
    </div>)}
   </div>
  </div>
  <button type="button" className="ribbon-toggle" aria-label={paused?'Resume scrolling invitation text':'Pause scrolling invitation text'} onClick={()=>setPaused(value=>!value)}>
   <span className={paused?'ribbon-play-mark':'ribbon-pause-mark'} aria-hidden="true"/>
  </button>
 </div>;
}
export default function App() {
 const automaticGreeting=useLocalInvitation();
 const [showReception, setShowReception] = useState(() => Date.now() < receptionEnds);
 useEffect(() => {
  if (showReception) {
   const timeout = window.setTimeout(() => setShowReception(false), Math.max(0, receptionEnds - Date.now()));
   return () => window.clearTimeout(timeout);
  }
 }, [showReception]);
 function readLanguage(){
  let saved=null;
  try {saved=localStorage.getItem('wedding-language');} catch {/* Shared links still work without storage. */}
  return languageFromPreferences(window.location.search,saved);
 }
 const [language,setLanguage]=useState(readLanguage);
 useEffect(()=>{
  const syncLanguage=()=>setLanguage(readLanguage());
  window.addEventListener('popstate',syncLanguage);
  return()=>window.removeEventListener('popstate',syncLanguage);
 },[]);
 const greeting=language==='auto'?automaticGreeting:{...GREETINGS[language],dir:GREETINGS[language].dir || 'ltr'};
 function changeLanguage(value:string){setLanguage(value);window.history.replaceState(window.history.state,'',languageUrl(window.location.href,value));try {if(value==='auto') localStorage.removeItem('wedding-language');else localStorage.setItem('wedding-language',value);} catch {/* Selection still works without storage. */}}

 return <div className="page-frame">
  <a className="skip-link" href="#invitation">Skip to wedding message</a>
  <main id="home">
   <Hero greeting={greeting} showReception={showReception}/>
   <Ribbon greeting={greeting}/>
   {showReception && <Reception/>}
   <ThankYou greeting={greeting}/>
   <Celebration greeting={greeting}/>
  </main>
  <footer><Band/><div className="footer-art"><p>With love</p><p>A little Bihar.<br/><em>A lot of love.</em></p><a href="#home">Payal & Venus <span aria-hidden="true">↑</span></a><span>30 NOVEMBER 2026 · WITH OUR FAMILIES</span></div><div className="language-settings"><label htmlFor="display-language">Display language</label><div className="language-select-wrap"><select id="display-language" value={language} onChange={event=>changeLanguage(event.target.value)} aria-describedby="language-help"><option value="auto">Automatic · use my location</option>{Object.entries(LANGUAGE_NAMES).map(([code,name])=><option key={code} value={code}>{name}</option>)}</select><span aria-hidden="true">⌄</span></div><p id="language-help">Changes the greeting, couple’s names, portrait caption and scrolling blessing. Copy this page’s URL to share your chosen language.</p><p className="language-status" role="status">{language==='auto'?`Automatic · ${LANGUAGE_NAMES[Object.keys(GREETINGS).find(key=>GREETINGS[key].lang===greeting.lang) || 'en']}`:`Selected · ${LANGUAGE_NAMES[language]}`}</p></div><Band/></footer><Analytics /><SpeedInsights /></div>;
}
