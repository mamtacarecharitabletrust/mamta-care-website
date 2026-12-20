/**
 * Certificate Recovery v1. Add to the ORIGINAL authorized Apps Script project.
 * Dispatch from its existing doPost only for action prefix desk_cert_recovery_.
 * Do not replace the original doPost/onFormSubmit or certificate generator.
 * Existing MC_DESK_SHARED_SECRET is required. Configure MC_CERT_RECOVERY_ENABLED=YES
 * only after a no-send health check and approved test. Optional
 * CERT_LEGACY_REG_ID is the verified historical registration spreadsheet ID.
 */
const MCCR_SOURCE='1IdEIAQEsaJ9QDmOQJiZ7C-rVHYZxDMvA8exoFxOBkWA';
const MCCR_FOLDER='1jRmu7-dyjL1unulM5JJw5cKdnk89K5de';
const MCCR_LEDGER='MC_Certificate_Recovery_History';
const MCCR_RELAY='certificate_recovery_v1';
function mccrNorm_(v){return String(v??'').trim().toUpperCase();}
function mccrPhone_(v){let d=String(v??'').replace(/\D/g,'');return d.length===12&&d.startsWith('91')?d.slice(2):d;}
function mccrEmail_(v){let s=String(v??'').trim().toLowerCase();return /^[^\s@<>"(),;]+@[^\s@<>"(),;]+\.[a-z]{2,}$/i.test(s)&&s.length<=180?s:'';}
function mccrReg_(v){let s=mccrNorm_(v);return /^[A-Z0-9][A-Z0-9/_-]{5,89}$/.test(s)?s:'';}
function mccrDriveId_(v){const s=String(v??'').trim(),m=s.match(/^https:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{15,90})(?:\/[A-Za-z0-9_-]+)?(?:\?[^#]*)?$/)||s.match(/^https:\/\/drive\.google\.com\/(?:open|uc)\?(?:export=download&)?id=([A-Za-z0-9_-]{15,90})(?:&[^#]*)?$/);return m?m[1]:'';}
function mccrEqual_(a,b){a=String(a||'');b=String(b||'');if(b.length<48||a.length!==b.length)return false;let x=0;for(let i=0;i<b.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0;}
function mccrReply_(data){return ContentService.createTextOutput(JSON.stringify({relay:MCCR_RELAY,...data})).setMimeType(ContentService.MimeType.JSON);}
function mccrRows_(){
 const props=PropertiesService.getScriptProperties(),ids=[...new Set([MCCR_SOURCE,props.getProperty('CERT_LEGACY_REG_ID')].filter(Boolean))],out=[];
 for(const id of ids){
  const sh=SpreadsheetApp.openById(id).getSheetByName('Form Responses 1');
  if(!sh||sh.getLastColumn()<17)throw Error('Registration schema unavailable');
  const rows=sh.getRange(1,1,Math.max(1,sh.getLastRow()),17).getDisplayValues();
  const h=rows.shift().map(mccrNorm_);
  if(h[1]!=='FULL NAME:'||h[2]!=='CONTACT NO:'||h[11]!=='EMAIL ADDRESS:'||h[12]!=='REGISTRATION ID'||h[13]!=='VERIFICATION STATUS'||h[14]!=='CERTIFICATE DOWNLOAD LINK')throw Error('Registration schema mismatch');
  for(const r of rows){
   const reg=mccrReg_(r[12]);if(!reg)continue;
   out.push({registration_id:reg,name:String(r[1]||'').trim(),phone:mccrPhone_(r[2]),email:mccrEmail_(r[11]),city:String(r[5]||'').trim(),hair_length:String(r[4]||'').trim(),verified:mccrNorm_(r[13])==='VERIFIED',pdfId:mccrDriveId_(r[14])});
  }
 }
 return out;
}
function mccrUnique_(rows,reg){const found=rows.filter(r=>r.registration_id===reg);if(found.length!==1||!found[0].verified||!found[0].pdfId||!found[0].name)return null;return found[0];}
function mccrSearch_(rows,mode,value){
 const q=mode==='registration'?mccrReg_(value):mode==='email'?mccrEmail_(value):mode==='mobile'?mccrPhone_(value):'';
 if(!q||(mode==='mobile'&&!/^\d{10}$/.test(q)))return null;
 const regIds=[...new Set(rows.filter(r=>(mode==='registration'?r.registration_id:mode==='mobile'?r.phone:r.email)===q).map(r=>r.registration_id))];
 return regIds.map(reg=>mccrUnique_(rows,reg)).filter(Boolean).slice(0,20);
}
function mccrFile_(r){
 const file=DriveApp.getFileById(r.pdfId);
 if(file.isTrashed()||file.getMimeType()!=='application/pdf'||!mccrNorm_(file.getName()).endsWith(' - '+r.registration_id+'.PDF'))throw Error('Original certificate identity mismatch');
 const parents=file.getParents();let allowed=false;while(parents.hasNext())if(parents.next().getId()===MCCR_FOLDER)allowed=true;
 if(!allowed||file.getSize()>5*1024*1024)throw Error('Original certificate unavailable');
 const blob=file.getBlob();
 const bytes=blob.getBytes();
 if(bytes.length<5||bytes[0]!==37||bytes[1]!==80||bytes[2]!==68||bytes[3]!==70||bytes[4]!==45)throw Error('Invalid original PDF');
 return blob.setName('Mamta_Hair_Donation_Certificate.pdf');
}
function mccrLedger_(create){
 const book=SpreadsheetApp.openById(MCCR_SOURCE);let sh=book.getSheetByName(MCCR_LEDGER);
 if(!sh&&create){sh=book.insertSheet(MCCR_LEDGER);sh.appendRow(['Request ID','Registration ID','Administrator','State','Timestamp','Recipient fingerprint']);sh.setFrozenRows(1);sh.hideSheet();}
 if(sh){const h=sh.getRange(1,1,1,6).getDisplayValues()[0];if(h.join('|')!=='Request ID|Registration ID|Administrator|State|Timestamp|Recipient fingerprint')throw Error('Invalid recovery ledger');}
 return sh;
}
function mccrHistory_(sh,reg){
 if(!sh||sh.getLastRow()<2)return [];
 return sh.getRange(2,1,sh.getLastRow()-1,6).getDisplayValues().filter(r=>r[1]===reg).slice(-15).reverse().map(r=>({request_id:r[0],administrator:r[2],state:r[3],timestamp:r[4]}));
}
function mccrHash_(r,secret){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,[r.registration_id,r.email,r.pdfId,secret].join('|'),Utilities.Charset.UTF_8));}
function mccrPublic_(r){return {registration_id:r.registration_id,name:r.name,email:r.email,city:r.city,hair_length:r.hair_length};}
function mcCertificateRecoveryPost_(p){
 try{
  const props=PropertiesService.getScriptProperties(),secret=props.getProperty('MC_DESK_SHARED_SECRET'),action=String(p?.action||'');
  if(!mccrEqual_(p?.secret,secret))return mccrReply_({ok:false,error:'Unauthorized'});
  const enabled=props.getProperty('MC_CERT_RECOVERY_ENABLED')==='YES';
  if(action==='desk_cert_recovery_health')return mccrReply_({ok:true,send_enabled:enabled,remaining_recipients:Math.max(0,MailApp.getRemainingDailyQuota())});
  if(!['desk_cert_recovery_search','desk_cert_recovery_pdf','desk_cert_recovery_send','desk_cert_recovery_history'].includes(action))return mccrReply_({ok:false,error:'Unsupported action'});
  const rows=mccrRows_();
  if(action==='desk_cert_recovery_search'){
   const matches=mccrSearch_(rows,p.mode,p.query);
   if(!matches)return mccrReply_({ok:false,error:'Enter an exact registration ID, mobile number or email.'});
   return mccrReply_({ok:true,records:matches.map(r=>({...mccrPublic_(r),revision:mccrHash_(r,secret)})),send_enabled:enabled});
  }
  const reg=mccrReg_(p.registration_id),r=mccrUnique_(rows,reg);
  if(!r)return mccrReply_({ok:false,error:'No unique verified certificate found.'});
  if(action==='desk_cert_recovery_history')return mccrReply_({ok:true,history:mccrHistory_(mccrLedger_(false),reg)});
  if(p.revision!==mccrHash_(r,secret))return mccrReply_({ok:false,error:'Certificate details changed. Search again.'});
  const blob=mccrFile_(r);
  if(action==='desk_cert_recovery_pdf')return mccrReply_({ok:true,pdf:Utilities.base64Encode(blob.getBytes())});
  if(!enabled||MailApp.getRemainingDailyQuota()<=10||!r.email)return mccrReply_({ok:false,error:'Email sending is not configured, quota reserved, or registered email unavailable.'});
  const request=String(p.request_id||''),admin=String(p.administrator||'').trim();
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(request)||!/^[A-Za-z0-9][A-Za-z0-9_.@-]{0,99}$/.test(admin)||p.confirmed!==true)return mccrReply_({ok:false,error:'Invalid confirmed administrator request'});
  const lock=LockService.getScriptLock();if(!lock.tryLock(10000))return mccrReply_({ok:false,error:'Recovery busy. Try again.'});
  try{
   const ledger=mccrLedger_(true),history=ledger.getLastRow()>1?ledger.getRange(2,1,ledger.getLastRow()-1,6).getDisplayValues():[];
   const duplicate=history.find(x=>x[0]===request);
   if(duplicate)return mccrReply_({ok:duplicate[1]===reg&&duplicate[3]==='ACCEPTED',state:duplicate[3],error:'Existing dispatch request. Check history.'});
   if(history.some(x=>x[1]===reg&&['RESERVED','UNKNOWN'].includes(x[3])))return mccrReply_({ok:false,state:'UNKNOWN',error:'Prior dispatch uncertain. Review Gmail Sent and ledger before retrying.'});
   const last=history.filter(x=>x[1]===reg&&x[3]==='ACCEPTED').pop();
   if(last&&Date.now()-Date.parse(last[4])<60000)return mccrReply_({ok:false,error:'Certificate recently resent. Wait before another intentional resend.'});
   const fresh=mccrUnique_(mccrRows_(),reg);
   if(!fresh||mccrHash_(fresh,secret)!==p.revision||MailApp.getRemainingDailyQuota()<=10)return mccrReply_({ok:false,error:'Record or quota changed. Search again.'});
   ledger.appendRow([request,reg,admin,'RESERVED',new Date().toISOString(),mccrHash_(fresh,secret)]);SpreadsheetApp.flush();
   const line=ledger.getLastRow();
   try{
    MailApp.sendEmail({to:fresh.email,subject:'Your Hair Donation Certificate – Mamta Care Charitable Trust',body:'Dear '+fresh.name+',\n\nAs requested, please find attached a digital copy of your previously issued Hair Donation Certificate.\n\nRegistration number: '+reg+'\n\nThank you for your generous contribution and for bringing hope to those affected by cancer-related hair loss.\n\nWarm regards,\nMamta Care Charitable Trust',attachments:[blob],name:'Mamta Care Charitable Trust'});
    ledger.getRange(line,4).setValue('ACCEPTED');SpreadsheetApp.flush();
    return mccrReply_({ok:true,state:'ACCEPTED',message:'MailApp accepted the original PDF for sending. Mailbox delivery is not confirmed.'});
   }catch(err){ledger.getRange(line,4).setValue('UNKNOWN');SpreadsheetApp.flush();return mccrReply_({ok:false,state:'UNKNOWN',error:'Send outcome uncertain. Check Gmail Sent; do not retry automatically.'});}
  }finally{lock.releaseLock();}
 }catch(err){return mccrReply_({ok:false,error:'Certificate source or relay unavailable. No new certificate was issued.'});}
}
