// Dedicated private certificate synchronization Worker. Never expose this API to browsers.
const REG=/^[A-Z0-9][A-Z0-9/_-]{5,74}$/;
const norm=v=>String(v??'').trim().toUpperCase().replace(/\s+/g,' ');
const last4=v=>{const s=String(v??'').replace(/\D/g,'');return s.length>=10&&s.length<=15?s.slice(-4):'';};
const fields=['id','donor','donationDate','certificateType','city','length','hairType','status','hairReceived','receivedDate','transit','centre','processing','making','implantation','completion','final','updated'];
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function authorize(request,env) {
  const secret=String(env.CERTIFICATE_SYNC_SECRET||'');
  if(secret.length<32)return false;
  const supplied=request.headers.get('Authorization')||'';
  if(supplied.length>512)return false;
  const enc=new TextEncoder();
  const [a,b]=await Promise.all([crypto.subtle.digest('SHA-256',enc.encode('Bearer '+secret)),crypto.subtle.digest('SHA-256',enc.encode(supplied))]);
  return crypto.subtle.timingSafeEqual(a,b);
}
const FACTS_SQL=`SELECT d.registration_id,d.full_name,d.phone,d.verification_status,d.followup_status,
 CASE WHEN b.donor_id IS NULL THEN 0 ELSE 1 END archived,
 CASE WHEN c.awb IS NOT NULL AND trim(c.awb)<>'' THEN 1 ELSE 0 END courier_booked,
 p.received_at parcel_at,p.received_location parcel_location,
 h.received_at hand_at,h.received_location hand_location,h.center_received_at hand_center_at,h.center_location hand_center_location,
 s.collected_at staff_collected_at,s.received_at staff_center_at,s.receiving_location staff_center_location,s.status staff_status,
 v.received_at volunteer_center_at,v.receiving_location volunteer_center_location,v.status volunteer_status,
 CASE WHEN coalesce(d.certificate_url,'') LIKE 'https://%' THEN 1 ELSE 0 END certificate_generated
 FROM donors d LEFT JOIN mc_donor_recycle b ON b.donor_id=d.id
 LEFT JOIN mcq_donor_couriers c ON c.donor_id=d.id
 LEFT JOIN mcct_parcel_receipts p ON p.donor_id=d.id
 LEFT JOIN mcct_hand_receipts_v191 h ON h.donor_id=d.id
 LEFT JOIN mcct_staff_hand_collections s ON s.donor_id=d.id
 LEFT JOIN mcct_hand_collections v ON v.donor_id=d.id
 WHERE d.registration_id IS NOT NULL AND trim(d.registration_id)<>'' LIMIT 2501`;
export function fact(row) {
  const centre=(location)=>/^(?:NASHIK|NASIK)(?: FABRICATION CENT(?:ER|RE))?$/i.test(String(location||'').trim());
  const receipts=[[row.parcel_at,row.parcel_location],[row.hand_center_at,row.hand_center_location],
    [row.staff_status==='received_at_center'?row.staff_center_at:0,row.staff_center_location],
    [row.volunteer_status==='received_at_center'?row.volunteer_center_at:0,row.volunteer_center_location]];
  const confirmed=receipts.filter(([at,loc])=>Number(at)>0&&centre(loc)).sort((a,b)=>Number(a[0])-Number(b[0]))[0];
  const physical=[Number(row.parcel_at)||0,Number(row.hand_at)||0,Number(row.staff_collected_at)||0,...receipts.map(([at])=>Number(at)||0)].filter(n=>n>0).sort((a,b)=>a-b)[0]||0;
  return {id:norm(row.registration_id),name:String(row.full_name||''),last4:last4(row.phone),verified:norm(row.verification_status)==='VERIFIED',
    closed:!!row.archived||/^(CANCELLED|EXPIRED|REJECTED)$/.test(norm(row.followup_status)),certificate_generated:!!row.certificate_generated,
    courier_booked:!!row.courier_booked,received_at:physical,centre_at:confirmed?Number(confirmed[0]):0,centre:confirmed?'Nashik Fabrication Center':''};
}
export function validRecord(x) {
  return x&&REG.test(x.id)&&/^\d{4}$/.test(x.last4)&&x.details&&Object.keys(x.details).length===fields.length&&fields.every(k=>typeof x.details[k]==='string'&&x.details[k].length<=500)&&x.details.id===x.id&&norm(x.details.status)==='VERIFIED'&&Array.isArray(x.timeline)&&x.timeline.length<=16&&x.timeline.every(t=>typeof t==='string'&&t.length<=180);
}
// Preserve confirmed milestones against blank, estimated or backwards snapshots.
const stageRanks={
 hairReceived:v=>/^(HAIR )?(RECIVED|RECEIVED)$/.test(v)?2:0,
 transit:v=>/^RECEIVED AT FABRICATION CENT(ER|RE)$/.test(v)?2:v==='IN TRANSIT'?1:0,
 processing:v=>v==='PROCESSING COMPLETED'?2:v==='UNDER PROCESSING'?1:0,
 making:v=>/^(COMPLETED|WIG MAKING COMPLETED)$/.test(v)?2:/^WIG MAKING IN (PROGESS|PROGRESS|PROCESS)$/.test(v)?1:0,
 implantation:v=>v==='HAIR IMPLANTED INTO WIG'?2:/^HAIR IMPLANTATION( IN PROCESS)?$/.test(v)?1:0,
 completion:v=>v==='WIG COMPLETED'?2:0,
 final:v=>/^(COMPLETED|DONATED)$/.test(v)?2:0
};
export function regresses(prior,next) {
 if(!prior)return false;
 return Object.entries(stageRanks).some(([k,rank])=>rank(norm(prior[k]))>rank(norm(next[k])))||
  ['receivedDate','centre'].some(k=>String(prior[k]||'').trim()&&!String(next[k]||'').trim());
}

async function readBounded(request) {
  const reader=request.body?.getReader();if(!reader)throw Error('body');
  const chunks=[];let size=0;for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>250000){await reader.cancel();throw Error('size');}chunks.push(value);}
  return JSON.parse(await new Blob(chunks).text());
}
export default {async fetch(request,env) {
  if(request.method!=='POST'||!await authorize(request,env))return reply({ok:false},403);
  try{
    const path=new URL(request.url).pathname;
    if(path==='/facts'){
      const rows=(await env.DB.prepare(FACTS_SQL).all()).results||[];
      if(rows.length>2500)return reply({ok:false,error:'Snapshot limit exceeded'},503);
      return reply({ok:true,facts:rows.map(fact)});
    }
    if(path!=='/publish')return reply({ok:false},404);
    const body=await readBounded(request);const rows=body.records;
    if(!Array.isArray(rows)||rows.length>10||new Set(rows.map(x=>x?.id)).size!==rows.length||!rows.every(validRecord))return reply({ok:false,error:'Invalid batch'},400);
    let published=0,unchanged=0,skipped=0;
    for(const x of rows){
      const current=(await env.DB.prepare("SELECT d.full_name,d.phone,d.verification_status,d.followup_status,CASE WHEN b.donor_id IS NULL THEN 0 ELSE 1 END archived FROM donors d LEFT JOIN mc_donor_recycle b ON b.donor_id=d.id WHERE upper(trim(d.registration_id))=? LIMIT 2").bind(x.id).all()).results||[];
      const prev=await env.DB.prepare('SELECT h.phone_last4,h.timeline,c.details FROM mc_public_historical_tracking h LEFT JOIN mc_tracking_certificate_view c USING(registration_id) WHERE h.registration_id=?').bind(x.id).first();
      if(current.length>1||current.some(d=>d.archived||/^(EXPIRED|CANCELLED|REJECTED)$/.test(norm(d.followup_status))||norm(d.verification_status)!=='VERIFIED'||norm(d.full_name)!==norm(x.details.donor)||last4(d.phone)!==x.last4)||(!current.length&&!prev)||prev&&prev.phone_last4!==x.last4){skipped++;continue;}
      const prior=prev?.details?JSON.parse(prev.details):null;
      if(prior&&(norm(prior.id)!==x.id||norm(prior.donor)!==norm(x.details.donor))){skipped++;continue;}
      if(regresses(prior,x.details)){skipped++;continue;}
      const historical=prev?JSON.parse(prev.timeline):[];
      const nextTimeline=[...x.timeline];
      if(historical.includes('Hair in transit')&&nextTimeline.some(v=>v.startsWith('Received at fabrication centre'))&&!nextTimeline.includes('Hair in transit')){const i=nextTimeline.findIndex(v=>v.startsWith('Received at fabrication centre'));nextTimeline.splice(i,0,'Hair in transit');}
      const details=JSON.stringify(x.details),timeline=JSON.stringify(nextTimeline);
      if(prev?.timeline===timeline&&prev?.details===details){unchanged++;continue;}
      // Never remove records; conditional statements prevent stale concurrent writes.
      const h=prev?env.DB.prepare('UPDATE mc_public_historical_tracking SET timeline=? WHERE registration_id=? AND phone_last4=? AND timeline=?').bind(timeline,x.id,x.last4,prev.timeline):env.DB.prepare('INSERT INTO mc_public_historical_tracking(registration_id,phone_last4,timeline) VALUES(?,?,?) ON CONFLICT(registration_id) DO NOTHING').bind(x.id,x.last4,timeline);
      const c=prior?env.DB.prepare('UPDATE mc_tracking_certificate_view SET details=? WHERE registration_id=? AND details=? AND EXISTS(SELECT 1 FROM mc_public_historical_tracking WHERE registration_id=? AND phone_last4=? AND timeline=?)').bind(details,x.id,prev.details,x.id,x.last4,timeline):env.DB.prepare('INSERT INTO mc_tracking_certificate_view(registration_id,details) SELECT ?,? WHERE EXISTS(SELECT 1 FROM mc_public_historical_tracking WHERE registration_id=? AND phone_last4=? AND timeline=?) ON CONFLICT(registration_id) DO NOTHING').bind(x.id,details,x.id,x.last4,timeline);
      const changes=await env.DB.batch([h,c]);if(changes.every(r=>r.meta?.changes===1))published++;else skipped++;
    }
    return reply({ok:true,published,unchanged,skipped});
  }catch(e){console.error('MC_CERT_SYNC',String(e?.name||'Error'));return reply({ok:false,error:'Sync failed'},503);}
}};
