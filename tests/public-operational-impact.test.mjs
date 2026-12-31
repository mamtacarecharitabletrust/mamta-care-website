import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Script,runInNewContext} from "node:vm";

const src=readFileSync("cloudflare/public-operational-impact-v6-addon.mjs","utf8");
const website=readFileSync("src/WebsiteUpdates.jsx","utf8");
const css=readFileSync("src/styles/website-updates.css","utf8");
const endpoint="https://mamta-donor-desk-launch-new.bharathairseva-in.workers.dev/api/public/operational-impact";
function setup(row){
 const prior=async()=>new Response("Existing Worker route untouched",{status:200});
 const worker={fetch:prior};
 const context={launch_wig_maker_portal_worker_default:worker,console:{error(){}},Response,URL,Date,Number,JSON};
 runInNewContext(src,context);
 const db={prepare(sql){
  return {first:async()=>row};
 }};
 return {worker,db};
}
test("read-only endpoint returns verified active pending and never leaks donor details",async()=>{
 const row={stored_total:160,in_bin:31,active_donor_rows:129,active_pending:73,completed_in_desk:56,cancelled:0,expired:0,legacy_cleared:0};
 const {worker,db}=setup(row);
 const response=await worker.fetch(new Request(endpoint),{DB:db},{});
 const payload=await response.json();
 assert.equal(response.status,200);
 assert.equal(payload.scope,"donor_desk_operational_queue");
 assert.equal(payload.active_pending,73);
 assert.equal(payload.in_bin,31);
 assert.equal(response.headers.get("access-control-allow-origin"),"*");
 const body=JSON.stringify(payload);
 for(const key of ["full_name","phone","awb","email","photo","registration_id","identity_proof"])assert.equal(body.includes('"'+key+'"'),false);
});
test("invalid database totals are never published",async()=>{
 const {worker,db}=setup({stored_total:160,in_bin:31,active_donor_rows:129,active_pending:140});
 const response=await worker.fetch(new Request(endpoint),{DB:db},{});
 assert.equal(response.status,503);
 assert.equal((await response.json()).ok,false);
});
test("unexpected methods blocked; other Worker routes unchanged",async()=>{
 const {worker,db}=setup({stored_total:160,in_bin:31,active_donor_rows:129,active_pending:73});
 const post=await worker.fetch(new Request(endpoint,{method:"POST"}),{DB:db},{});
 assert.equal(post.status,405);
 const legacy=await worker.fetch(new Request(endpoint.replace("operational-impact","other-service")),{DB:db},{});
 assert.equal(await legacy.text(),"Existing Worker route untouched");
});
test("SQL only reads D1 and excludes archived/closed statuses",()=>{
 assert.doesNotThrow(()=>new Script(src));
 assert.match(src,/LEFT JOIN mc_donor_recycle/);
 assert.match(src,/b\.donor_id IS NULL AND d\.followup_status IN \('Pending','Not answered','Call again'\)/);
 assert.match(src,/case/i);
 assert.doesNotMatch(src,/UPDATE donors|INSERT INTO donors|DELETE FROM donors/);
 assert.doesNotMatch(src,/\.scheduled=/);
 assert.match(src,/MCCT_IMPACT_V6_PREVIOUS_FETCH\.call\(this,req,env,ctx\)/);
});
test("public homepage shows verified total registrations and wigs, with live status and no operational queue",()=>{
 assert.doesNotMatch(website,/DONOR_DESK_OPERATIONS_FEED|operational-impact|current active follow-ups|LIVE DONOR DESK|Pending donations|Hair donations completed/);
 assert.match(website,/data\.total !== data\.completed \+ data\.pending/);
 assert.match(website,/setMetrics\(\{ registrations: data\.total, live: true, checkedAt: Date\.now\(\) \}\)/);
 assert.match(website,/ImpactNumber amount=\{registrations\} label="Hair donation registrations" primary/);
 assert.match(website,/ImpactNumber amount=\{wigsDonated\} label="Wigs donated"/);
 assert.match(website,/registrationIsLive \? "LIVE" : registrations !== null \? "LAST REPORTED"/);
 assert.match(website,/previous \? \{ \.\.\.previous, live: false \}/);
 assert.match(website,/setInterval\(update, 120000\)/);
 assert.match(website,/wigsDonated === null && !drives\.length/);
 assert.match(css,/\.mcct-registration-status\.is-live/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});

test("prominent live milestone is directly after hero with published updates in their original section",()=>{
 const home=readFileSync("src/HomeExperience.jsx","utf8");
 const embed=readFileSync("src/WebsiteUpdatesEmbed.jsx","utf8");
 assert.ok(home.indexOf('id="mcct-public-impact-feature"')<home.indexOf('id="plan-donation"'));
 assert.ok(home.indexOf('id="mcct-weekly-website-anchor"')>home.indexOf("<OurWorkShowcase/>"));
 assert.match(embed,/WebsiteUpdates impactTarget=\{target.impact\}/);
 assert.match(website,/createPortal\(impact, impactTarget\)/);
 assert.match(website,/From Mamta Care’s published registration and wig records/);
 assert.match(website,/Last checked/);
 assert.doesNotMatch(website,/Math\.random\(/);
});
