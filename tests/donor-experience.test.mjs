import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import scanFrame from "../src/data/hair-scan-frame.mjs";
const home=readFileSync("src/App.jsx","utf8");
const hero=readFileSync("src/ProductionHome.jsx","utf8");
const experience=readFileSync("src/DonorExperience.jsx","utf8");
test("restored donation and post-shave program appear before the existing journey",()=>{
 assert.match(home,/<CompleteDonation \/>\s*<HairGrowthProgram \/>\s*<DonationPlanning \/>\s*<PublicJourney \/>/);
 assert.match(home,/path="\/hair-growth"/);
 assert.doesNotMatch(hero,/Free wigs, transparent conditions/);
 assert.match(experience,/hair-registration\?method=head_shave/);
 assert.match(experience,/hair-growth\?after=head-shave/);
 assert.match(experience,/Shaved or no hair/);
});
test("wellness visit request is consent-driven, no fake booking or OTP",()=>{
 assert.match(experience,/https:\/\/wa.me\/918500012190/);
 assert.match(experience,/not a confirmed booking/);
 assert.match(experience,/Secure mobile-number sign-in requires an active SMS verification service/);
 assert.doesNotMatch(experience,/fetch\(|localStorage|sessionStorage|Sample Member|DEMO-2026/);
});
test("photo analysis is sandboxed and times out without falsely reporting a result",()=>{
 assert.match(experience,/setAttribute\("sandbox","allow-scripts"\)/);
 assert.match(experience,/setTimeout\(fallback,25000\)/);
 assert.match(experience,/e.source!==iframe.contentWindow/);
 assert.match(scanFrame,/Content-Security-Policy/);
 assert.match(scanFrame,/image_segmenter/);
 assert.match(scanFrame,/parent.postMessage\(\{ok:false\}/);
});
