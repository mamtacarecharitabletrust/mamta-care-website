import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {createHash} from "node:crypto";
import {parsePostalDirectory,searchPostalDirectory,postOfficesForPin} from "../src/data/postal-directory.mjs";
import {evaluateManualLength,calibratedLength,analysePhoto,detectPaper,detectPinkTie} from "../src/data/hair-measurement.mjs";

const raw=gunzipSync(Buffer.concat(readdirSync("data/postal-directory").filter(n=>/^part-\d\d$/.test(n)).sort().map(n=>readFileSync("data/postal-directory/"+n))));
const directory=parsePostalDirectory(raw.toString("utf8"));

test("restored directory matches the exact earlier deployment and covers all states/UTs",()=>{
 assert.equal(createHash("sha1").update(raw).digest("hex"),"33bf56b9b0c39d5ab6f522554fef47dfb8ad8258");
 assert.equal(directory.pins.size,19586);
 assert.equal(directory.offices,165625);
 assert.equal(directory.states.length,36);
 assert.equal(directory.rows.length,21162);
 assert.throws(()=>parsePostalDirectory("500081|Hyderabad|Telangana|Cyberabad"),/Incomplete/);
});
test("exact PIN returns correct post offices and multiple office variants",()=>{
 assert.deepEqual(postOfficesForPin(directory,"500081"),[{name:"Cyberabad",pin:"500081",district:"Hyderabad",state:"Telangana"}]);
 assert.ok(postOfficesForPin(directory,"500003").some(o=>o.name==="Secunderabad"));
 assert.ok(postOfficesForPin(directory,"110001").length>5);
 assert.ok(postOfficesForPin(directory,"999999").length===0);
 assert.ok(searchPostalDirectory(directory,"500081").every(r=>r.row.pin==="500081"));
});
test("localities, alternate city names, script aliases, prefixes and region filters",()=>{
 assert.ok(searchPostalDirectory(directory,"Hyderabad","Telangana").some(r=>r.row.pin==="500001"));
 assert.ok(searchPostalDirectory(directory,"Secunderabad").some(r=>r.row.pin==="500003"));
 assert.ok(searchPostalDirectory(directory,"హైదరాబాద్").length>0);
 assert.ok(searchPostalDirectory(directory,"Bangalore","Karnataka").length>0);
 assert.ok(searchPostalDirectory(directory,"Kolkata","West Bengal").some(r=>r.row.pin==="700001"));
 assert.ok(searchPostalDirectory(directory,"5000","Telangana").length>0);
 assert.ok(searchPostalDirectory(directory,"Hyderabad","Kerala").length===0);
});
test("14-inch threshold is exactly 35.56cm, and 12 inches is short by 2 inches",()=>{
 let result=evaluateManualLength("12","in");
 assert.equal(result.eligible,false);assert.equal(result.cm,30.48);assert.equal(result.shortfallIn,2);assert.ok(Math.abs(result.shortfallCm-5.08)<1e-8);
 assert.equal(evaluateManualLength("35.56","cm").eligible,true);
 assert.equal(evaluateManualLength("35.55","cm").eligible,false);
 assert.equal(evaluateManualLength("14","in").eligible,true);
 assert.equal(evaluateManualLength("13.999","in").eligible,false);
 assert.equal(evaluateManualLength("0","in"),null);
 assert.equal(evaluateManualLength("invalid","in"),null);
});
function fixture({paper=true,tie=true,hair=true}={}){
 const width=500,height=500,data=new Uint8ClampedArray(width*height*4);
 function pixel(x,y,r,g,b){const n=(y*width+x)*4;data.set([r,g,b,255],n)}
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)pixel(x,y,125,140,145);
 if(paper)for(let y=75;y<375;y++)for(let x=260;x<472;x++)pixel(x,y,247,248,246);
 if(hair)for(let y=100;y<440;y++){const half=Math.max(6,21-Math.floor((y-100)*.045));for(let x=122-half;x<=122+half;x++)pixel(x,y,36,28,25)}
 if(tie)for(let y=98;y<106;y++)for(let x=104;x<141;x++)pixel(x,y,230,65,148);
 return {data,width,height};
}
test("automatic calibrated contrast scan identifies paper/tie/hair and returns a measured estimate",()=>{
 const image=fixture(),paper=detectPaper(image),tie=detectPinkTie(image,paper);
 assert.ok(paper);assert.ok(tie);
 const r=analysePhoto(image,null);
 assert.equal(r.method,"contrast");assert.ok(r.estimate);
 assert.ok(Math.abs(r.estimate.cm-33.5)<1.2,JSON.stringify(r.estimate));
});
test("AI hair mask produces a calibrated estimate and automatically proposes exact image marks",()=>{
 const image=fixture(),width=250,height=250,data=new Uint8Array(width*height);
 for(let y=50;y<220;y++){const w=Math.max(3,10-Math.floor((y-50)*.045));for(let x=61-w;x<=61+w;x++)data[y*width+x]=1}
 const r=analysePhoto(image,{width,height,data});
 assert.equal(r.method,"ai");assert.ok(r.estimate);assert.ok(r.points.every(Boolean));
});
test("unscaled, ambiguous, or cropped photos cannot fabricate inches",()=>{
 assert.equal(analysePhoto(fixture({paper:false}),null).estimate,null);
 assert.equal(analysePhoto(fixture({tie:false}),null).estimate,null);
 assert.equal(analysePhoto(fixture({hair:false}),null).estimate,null);
 const points=[{x:.75,y:.1},{x:.75,y:.4},{x:.25,y:.1},{x:.25,y:.4}];
 const r=calibratedLength(points,29.7,500,500);
 assert.ok(Math.abs(r.cm-29.7)<1e-8);assert.equal(calibratedLength([null,...points.slice(1)],29.7,500,500),null);
});

test("a valid PIN or city alone is sufficient without forcing a postal-office selection",async()=>{
 const {lookupPostalLocation}=await import("../src/data/postal-directory.mjs");
 const pin=lookupPostalLocation(directory,"500003");
 assert.equal(pin.kind,"found");assert.equal(pin.pinCount,1);assert.ok(pin.matches.some(x=>x.name==="Secunderabad"));
 const city=lookupPostalLocation(directory,"Hyderabad");
 assert.equal(city.kind,"found");assert.ok(city.pinCount>1);assert.ok(city.matches.some(x=>x.pin==="500001"));
 const bangalore=lookupPostalLocation(directory,"Bangalore");
 assert.equal(bangalore.kind,"found");assert.ok(bangalore.matches.some(x=>x.state==="Karnataka"));
 assert.equal(lookupPostalLocation(directory,"హైదరాబాద్").kind,"found");
 assert.equal(lookupPostalLocation(directory,"999999").kind,"not-found");
 assert.equal(lookupPostalLocation(directory,"500").kind,"invalid");
 assert.equal(lookupPostalLocation(directory,"").kind,"invalid");
 assert.equal(lookupPostalLocation(null,"Hyderabad").kind,"unavailable");
 assert.ok(!Object.hasOwn(city,"available")&&!Object.hasOwn(pin,"pickupAvailable"));
});
test("one-input location form directs users to register before arranging collection",()=>{
 const postal=readFileSync("src/PostalCollection.jsx","utf8"),experience=readFileSync("src/DonorExperience.jsx","utf8"),style=readFileSync("src/styles/donor-experience.css","utf8");
 assert.match(postal,/Only one is needed/);
 assert.match(postal,/id="mc-location-input"/);
 assert.match(postal,/href="\/hair-registration" className="mc-action mc-primary mc-register-now">Register Now/);
 assert.match(postal,/Doorstep collection is subject to team confirmation/);
 assert.match(postal,/mc-register-arrow/);
 assert.ok(postal.indexOf("Register first")<postal.indexOf("View matching postal locations"));
 assert.match(experience,/tool!=="collection"&&<div className="mc-planning-end"/);
 assert.match(style,/clip-path:polygon\(/);
 assert.match(style,/prefers-reduced-motion:reduce\)\{\.mc-register-arrow\.is-guiding\{animation:none/);
});
