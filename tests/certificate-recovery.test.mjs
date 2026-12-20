import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const gs=fs.readFileSync(new URL('../apps-script/MamtaCertificateRecovery.gs',import.meta.url),'utf8');
const worker=fs.readFileSync(new URL('../cloudflare/certificate-recovery-v1-addon.mjs',import.meta.url),'utf8');
const g=new Function(gs+'\nreturn {mccrPhone_,mccrDriveId_,mccrSearch_};')();
const donor={registration_id:'1234-567890/M/2022',name:'QA ONLY',phone:'9000000001',email:'qa@example.invalid',verified:true,pdfId:'FictionalDriveFileId123'};
test('normalizes Indian phone prefix',()=>assert.equal(g.mccrPhone_('+91 9000000001'),donor.phone));
test('recognizes approved Drive URL',()=>assert.equal(g.mccrDriveId_('https://drive.google.com/file/d/FictionalDriveFileId123/view'),donor.pdfId));
test('rejects unrelated host',()=>assert.equal(g.mccrDriveId_('https://evil.example/file/d/FictionalDriveFileId123'),''));
test('normalizes email',()=>assert.equal(g.mccrSearch_([donor],'email','QA@example.invalid').length,1));
test('rejects duplicate registration',()=>assert.equal(g.mccrSearch_([donor,donor],'registration',donor.registration_id).length,0));
test('rejects suffix-only mobile',()=>assert.equal(g.mccrSearch_([donor],'mobile','0001'),null));
test('blocks unverified donor',()=>assert.equal(g.mccrSearch_([{...donor,verified:false}],'registration',donor.registration_id).length,0));
function setup(role){
 const entry={fetch:async()=>new Response('prior')};
 new Function('launch_wig_maker_portal_worker_default','currentUser',worker)(entry,async()=>role?{role,username:'QA'}:null);
 return entry;
}
test('requires authentication',async()=>assert.equal((await setup(null).fetch(new Request('https://example.invalid/app/certificate-recovery'),{DB:{}},{})).status,401));
test('staff is not authorized',async()=>assert.equal((await setup('staff').fetch(new Request('https://example.invalid/app/certificate-recovery'),{DB:{}},{})).status,403));
test('rejects cross-origin POST',async()=>assert.equal((await setup('admin').fetch(new Request('https://example.invalid/api/admin/certificate-recovery/search',{method:'POST',headers:{Origin:'https://evil.invalid','Content-Type':'application/json'},body:'{}'}),{DB:{}},{})).status,403));
test('unrelated registration route unchanged',async()=>assert.equal(await (await setup(null).fetch(new Request('https://example.invalid/register'),{DB:{}},{})).text(),'prior'));
