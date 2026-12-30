import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const ui=readFileSync("src/HairDonationRegistration.jsx","utf8");
const css=readFileSync("src/styles/hair-registration.css","utf8");
const app=readFileSync("src/App.jsx","utf8");
const routes=JSON.parse(readFileSync("vercel.json","utf8"));

test("the existing secure donor form, original submission endpoint and photo fields remain intact",()=>{
 assert.match(app,/hairDonationForm:\s*"\/hair-registration"/);
 assert.match(ui,/function HairDonationRegistration/);
 assert.match(ui,/\/api\/hair-registration/);
 assert.match(ui,/\/api\/hair-registration-status/); assert.match(ui,/\?submission_uuid=/);
 assert.match(ui,/submission_uuid:\s*requestId\.current/);
 assert.match(ui,/body\.append\("front",files\.front\)/);
 assert.match(ui,/body\.append\("back",files\.back\)/);
 assert.match(ui,/const token = await freshSecurityToken\(\)/); assert.match(ui,/body\.set\("turnstile", await freshSecurityToken\(true\)\)/);
 assert.match(ui,/const \[step, setStep\] = useState\(1\)/);
 assert.match(ui,/const \[method, setMethod\] = useState\(\(\) => new URLSearchParams\(window.location.search\).get\("method"\) === "head_shave" \? "head_shave" : "haircut"\)/);
 assert.ok(routes.rewrites.some(r=>r.source==="/api/hair-registration" && r.destination.endsWith("/api/register")));
});

test("donors see a circular loading animation during the original submission",()=>{
 assert.match(ui,/step === 4 && submitting && <div className="mchr-submitting-progress"/);
 assert.match(ui,/className="mchr-loading-ring mchr-loading-ring-small"/);
 assert.match(ui,/Submitting your hair donation registration/);
 assert.match(ui,/aria-busy="true"/);
 assert.match(css,/@keyframes mchr-registration-spin/);
 assert.match(css,/\.mchr-loading-ring\s*\{/);
 assert.match(css,/animation:mchr-registration-spin/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});

test("pending official registration shows saved-photo receipt, not a false completed number",()=>{
 assert.match(ui,/syncPending \? <section className="mchr-panel mchr-pending"/);
 assert.match(ui,/receiptConfirmed \? <p>/);
 assert.match(ui,/setReceiptConfirmed\(result\?\.photos_received === true\)/);
 assert.match(ui,/response\.ok && result\?\.ok === true && result\?\.photos_received === true/);
 assert.match(ui,/Finalizing your registration/); assert.match(ui,/Your official registration number will appear automatically/);
 assert.match(ui,/if \(receiptConfirmed\) return/);
 assert.match(ui,/Please do not register again/); assert.match(ui,/Please do not start a second registration/);
 assert.match(ui,/className="mchr-success-icon" aria-hidden="true"/);
 assert.match(ui,/Technical reference for support only/); assert.doesNotMatch(ui,/Check my application/); assert.match(ui,/status\.status === 404 && !retried/);
 assert.match(ui,/checkRegistrationStatus/);
 assert.match(ui,/window\.setInterval\(poll, 5000\)/);
 assert.match(ui,/No administrator photo approval is required/);
 assert.doesNotMatch(ui,/Your registration needs Administrator review|under administrator scrutiny/i);
});

test("only official success response shows the official registration number and contact",()=>{
 assert.match(ui,/if \(response\.ok && result\?\.ok === true && result\?\.registered && result\?\.registration_id\)/);
 assert.match(ui,/if \(!res\.ok \|\| result\?\.ok !== true \|\| !result\?\.registration_id\)/);
 assert.match(ui,/setTestResult\(\{registration_id:result\.registration_id\}\)/);
 assert.match(ui,/finished \? <section className="mchr-panel mchr-success"/);
 assert.match(ui,/Registration Successful!/);
 assert.match(ui,/Your official hair donation registration number/);
 assert.match(ui,/className="mchr-registration-number"/);
 assert.match(ui,/testResult\?\.registration_id/);
 assert.match(ui,/Kindly contact Mamta Care Charitable Trust with your registration number/);
 assert.match(ui,/href="tel:\+918500012190"/);
 assert.match(ui,/8500012190/);
 assert.doesNotMatch(ui,/setTestResult\(\{registration_id:\s*requestId\.current/);
 assert.doesNotMatch(ui,/href="https:\/\/forms\.gle/);
});
