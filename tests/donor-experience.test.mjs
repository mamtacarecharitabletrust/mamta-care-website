import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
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
test("photo analysis loads pinned same-origin assets and exposes marker correction instead of a dead end",()=>{
 const camera=readFileSync("src/HairPhotoMeasurement.jsx","utf8");
 assert.match(camera,/import\("@mediapipe\/tasks-vision"\)/);
 assert.match(camera,/FilesetResolver.forVisionTasks\("\/hair-scan-assets"\)/);
 assert.match(camera,/selfie_multiclass_256x256.tflite/);
 assert.match(camera,/getAsUint8Array\(\).slice\(\)/);
 assert.match(camera,/Measure on photo/);
 assert.match(camera,/setTimeout\(/);
 assert.doesNotMatch(camera,/cdn.jsdelivr|storage.googleapis|FormData|fetch\(/);
});
