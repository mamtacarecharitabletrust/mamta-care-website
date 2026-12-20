/* Certificate Recovery v1 — append-only Donor Desk Worker addon.
 * Depends only on the existing currentUser, SOCIAL_BRIDGE_URL,
 * MC_DESK_SHARED_SECRET and existing fetch wrapper chain.
 * No background jobs, public routes, source writes or certificate generation.
 */
const MC_RECOVERY_PREVIOUS=launch_wig_maker_portal_worker_default.fetch;
const MC_RECOVERY_ROOT='/app/certificate-recovery';
const MC_RECOVERY_API='/api/admin/certificate-recovery/';
function mcrHeaders(type='application/json; charset=utf-8'){return {'Content-Type':type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};}
function mcrJson(v,status=200){return new Response(JSON.stringify(v),{status,headers:mcrHeaders()});}
async function mcrRelay(env,action,data={}){
 const url=new URL(String(env.SOCIAL_BRIDGE_URL||''));
 if(url.protocol!=='https:'||url.hostname!=='script.google.com'||url.username||url.password||!/^\/macros\/s\/[^/]+\/exec$/.test(url.pathname)||String(env.MC_DESK_SHARED_SECRET||'').length<48)throw Error('Recovery relay unavailable');
 const res=await fetch(url.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,action:'desk_cert_recovery_'+action,secret:env.MC_DESK_SHARED_SECRET}),redirect:'follow',signal:AbortSignal.timeout(30000)});
 if(!res.ok)throw Error('Recovery relay unavailable');
 const raw=await res.text();
 if(raw.length>(action==='pdf'?7500000:50000))throw Error('Unexpected response');
 const reply=JSON.parse(raw);
 if(reply?.relay!=='certificate_recovery_v1'||typeof reply.ok!=='boolean')throw Error('Recovery relay not installed');
 return reply;
}
const MCR_PAGE='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Certificate Recovery | Mamta Care</title><style nonce="__NONCE__">*{box-sizing:border-box}body{margin:0;background:#f0f6f4;color:#153d35;font:16px system-ui,sans-serif}main{max-width:770px;margin:auto;padding:24px 16px}header{background:#10594d;color:white;padding:18px 20px}header a{color:white}h1{font-size:27px;margin:8px 0}p{line-height:1.5}section{background:white;border:1px solid #c9ded8;border-radius:16px;padding:18px;margin-top:16px}label{display:block;font-weight:650;margin-top:12px}input,select,button{font:inherit;min-height:46px;border-radius:9px}input,select{border:1px solid #a4c2b8;padding:10px;width:100%}button{background:#126758;color:white;border:0;padding:11px 17px;font-weight:650;cursor:pointer}button:disabled{opacity:.45;cursor:not-allowed}button.secondary{background:#e4f1ed;color:#114e43}form button{margin-top:14px;width:100%}.actions{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}dl{display:grid;grid-template-columns:minmax(110px,auto) 1fr;gap:10px;font-size:15px}dt{color:#54756d}dd{margin:0;overflow-wrap:anywhere}#status{min-height:24px;overflow-wrap:anywhere}.sub{color:#54756d;font-size:14px}#results button{width:100%;text-align:left;margin:6px 0}ul{padding-left:20px}</style></head><body><header><a href="/app/premium/certificates">‹ Certificates</a><h1>Certificate Recovery</h1></header><main><section><form id="search"><label for="mode">Search by</label><select id="mode"><option value="registration">Registration number</option><option value="mobile">Mobile number</option><option value="email">Registered email</option></select><label for="query">Exact matching detail</label><input id="query" required maxlength="180" autocomplete="off" placeholder="Enter registration number"><button id="find" type="submit">Find certificate</button></form><p class="sub">Only verified, previously issued original certificates. No new certificate or payment is created.</p><p id="status" role="status"></p><div id="results"></div></section><section id="detail" hidden><h2>Verify original record</h2><dl id="fields"></dl><div class="actions"><button id="preview" class="secondary">Preview PDF</button><button id="download" class="secondary">Download PDF</button><button id="send">Send email</button></div><p class="sub">The PDF will be attached and sent only to the registered address.</p><p id="delivery" role="status"></p><h3>Resend history</h3><ul id="history"></ul></section></main><script nonce="__NONCE__">(function(){"use strict";const $=id=>document.getElementById(id);let selected=null,busy=false,sendEnabled=false,requestId=null;const label=s=>document.createTextNode(s);async function api(action,data){const r=await fetch("/api/admin/certificate-recovery/"+action,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});if(action==="pdf"&&r.ok&&r.headers.get("Content-Type").includes("application/pdf"))return r.blob();const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error||"Request failed");return j}function body(){return {registration_id:selected.registration_id,revision:selected.revision}}function buttons(){for(const i of ["preview","download"])$(i).disabled=busy||!selected;$("send").disabled=busy||!selected||!selected.email||!sendEnabled}async function history(){try{const j=await api("history",body());$("history").replaceChildren(...j.history.map(h=>{const li=document.createElement("li");li.textContent=[h.timestamp,h.state,h.administrator].join(" · ");return li}));if(!j.history.length)$("history").textContent="No recovery dispatch yet."}catch(e){$("history").textContent="History unavailable."}}async function choose(r){selected=r;requestId=null;$("detail").hidden=false;$("fields").replaceChildren();$("delivery").textContent=sendEnabled?"":"Email relay is not enabled.";for(const [k,v] of [["Donor",r.name],["Registration",r.registration_id],["Email",r.email],["City",r.city],["Hair length",r.hair_length]]){const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=k;dd.textContent=v||"Not recorded";$("fields").append(dt,dd)}buttons();await history()}$("search").addEventListener("submit",async e=>{e.preventDefault();if(busy)return;busy=true;selected=null;$("detail").hidden=true;$("find").disabled=true;$("results").replaceChildren();$("status").textContent="Looking up original certificates…";try{const j=await api("search",{mode:$("mode").value,query:$("query").value.trim()});sendEnabled=j.send_enabled===true;$("status").textContent=j.records.length?"Select the matching verified certificate.":"No unique verified certificate found.";for(const r of j.records){const b=document.createElement("button");b.className="secondary";b.textContent=r.name+" · "+r.registration_id;b.addEventListener("click",()=>choose(r));$("results").append(b)}}catch(e){$("status").textContent=e.message}finally{busy=false;$("find").disabled=false;buttons()}});async function file(download){if(!selected||busy)return;busy=true;buttons();const tab=download?null:window.open("about:blank","_blank");try{const blob=await api("pdf",body());const url=URL.createObjectURL(blob);if(download){const a=document.createElement("a");a.href=url;a.download="Mamta_Hair_Donation_Certificate.pdf";a.click()}else if(tab){tab.opener=null;tab.location.href=url}else{const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener";a.textContent="Open original PDF";$("delivery").replaceChildren(a)}setTimeout(()=>URL.revokeObjectURL(url),120000)}catch(e){if(tab)tab.close();$("delivery").textContent=e.message}finally{busy=false;buttons()}}$("preview").onclick=()=>file(false);$("download").onclick=()=>file(true);$("send").onclick=async()=>{if(busy||!selected||!sendEnabled||!selected.email)return;if(!confirm("Send this original certificate to "+selected.email+"?"))return;busy=true;buttons();requestId=requestId||crypto.randomUUID();try{const j=await api("send",{...body(),request_id:requestId,confirmed:true});$("delivery").textContent=j.message||"Send accepted. Delivery not confirmed.";requestId=null}catch(e){$("delivery").textContent=e.message+" Review resend history before attempting again."}finally{busy=false;buttons();await history()}};})();</script></body></html>';
launch_wig_maker_portal_worker_default.fetch=async function(req,env,ctx){
 const url=new URL(req.url),p=url.pathname,api=p.startsWith(MC_RECOVERY_API);
 if(p!==MC_RECOVERY_ROOT&&!api){
  const res=await MC_RECOVERY_PREVIOUS.call(this,req,env,ctx);
  if(req.method==='GET'&&['/app/premium/certificates','/app/premium','/app','/'].includes(p)&&res.ok&&(res.headers.get('Content-Type')||'').includes('text/html')){
   let u;try{u=await currentUser(req,env.DB)}catch(_){return res}
   if(u?.role==='admin'){
    return new HTMLRewriter().on('body',{element(e){e.prepend('<div><a href="/app/certificate-recovery">Certificate Recovery · Previous certificates</a></div>',{html:true})}}).transform(res);
   }
  }
  return res;
 }
 let user;try{user=await currentUser(req,env.DB)}catch(_){return mcrJson({ok:false,error:'Session unavailable'},503)}
 if(!user)return mcrJson({ok:false,error:'Sign in to Donor Desk'},401);
 if(user.role!=='admin')return mcrJson({ok:false,error:'Administrator only'},403);
 if(p===MC_RECOVERY_ROOT){
  if(req.method!=='GET')return mcrJson({ok:false,error:'Method not allowed'},405);
  const nonce=Array.from(crypto.getRandomValues(new Uint8Array(20)),x=>x.toString(16).padStart(2,'0')).join('');
  return new Response(MCR_PAGE.replaceAll('__NONCE__',nonce),{headers:{...mcrHeaders('text/html; charset=utf-8'),'Content-Security-Policy':"default-src 'none';script-src 'nonce-"+nonce+"';style-src 'nonce-"+nonce+"';connect-src 'self';base-uri 'none';frame-ancestors 'none';form-action 'none'"}});
 }
 const action=p.slice(MC_RECOVERY_API.length);
 if(!['search','pdf','send','history'].includes(action)||req.method!=='POST')return mcrJson({ok:false,error:'Invalid recovery request'},405);
 if(req.headers.get('Origin')!==url.origin)return mcrJson({ok:false,error:'Origin verification failed'},403);
 if(!String(req.headers.get('Content-Type')||'').startsWith('application/json'))return mcrJson({ok:false,error:'Invalid content type'},415);
 let data;try{const raw=await req.text();if(raw.length>4000)throw Error('too large');data=JSON.parse(raw);if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid')}catch(_){return mcrJson({ok:false,error:'Invalid request'},400)}
 let args;
 if(action==='search'){args={mode:data.mode,query:String(data.query||'').trim().slice(0,180)};}
 else{args={registration_id:String(data.registration_id||'').trim().slice(0,90),revision:String(data.revision||'').slice(0,150)};if(action==='send'){if(data.confirmed!==true)return mcrJson({ok:false,error:'Verify details before sending'},400);args={...args,confirmed:true,request_id:String(data.request_id||'').slice(0,36),administrator:String(user.username||'')};}}
 try{
  const result=await mcrRelay(env,action,args);
  if(!result.ok)return mcrJson({ok:false,error:String(result.error||'Recovery failed'),state:result.state||null},409);
  if(action==='pdf'){
   if(typeof result.pdf!=='string'||result.pdf.length>7000000)return mcrJson({ok:false,error:'Original PDF unavailable'},424);
   const bytes=Uint8Array.from(atob(result.pdf),x=>x.charCodeAt(0));if(bytes.length<5||bytes.length>5*1024*1024||bytes[0]!==37||bytes[1]!==80||bytes[2]!==68||bytes[3]!==70||bytes[4]!==45)return mcrJson({ok:false,error:'Original PDF unavailable'},424);
   return new Response(bytes,{headers:{...mcrHeaders('application/pdf'),'Content-Disposition':'inline; filename="Mamta_Hair_Donation_Certificate.pdf"'}});
  }
  return mcrJson(result);
 }catch(_){return mcrJson({ok:false,error:action==='send'?'Email outcome uncertain. Check resend history before retrying.':'Certificate recovery relay unavailable.'},503)}
};
