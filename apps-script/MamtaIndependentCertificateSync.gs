/**
 * Independent, time-driven certificate tracking. Add to the existing certificate
 * spreadsheet Apps Script project; do not replace its certificate generator.
 * Configure CERT_SYNC_URL, CERT_SYNC_SECRET, CERT_MASTER_ID, CERT_REG_ID,
 * optionally CERT_LEGACY_REG_ID in private Script Properties.
 * Activate only after reviewing the staging dry run.
 */
const mcCertSyncFields_=['id','donor','donationDate','certificateType','city','length','hairType','status','hairReceived','receivedDate','transit','centre','processing','making','implantation','completion','final','updated'];
function mcCertSyncNorm_(v){return String(v==null?'':v).trim().toUpperCase().replace(/\s+/g,' ');}
function mcCertSyncPhone_(v){const d=String(v||'').replace(/\D/g,'');return d.length>=10&&d.length<=15?d.slice(-4):'';}
function mcCertSyncGroup_(rows,index){const out=new Map();for(const row of rows){const id=mcCertSyncNorm_(row[index]);if(!/^[A-Z0-9][A-Z0-9/_-]{5,74}$/.test(id))continue;if(!out.has(id))out.set(id,[]);out.get(id).push(row);}return out;}
function mcCertSyncRequest_(path,data){
  const p=PropertiesService.getScriptProperties(),base=String(p.getProperty('CERT_SYNC_URL')||'').replace(/\/$/,''),secret=p.getProperty('CERT_SYNC_SECRET')||'';
  if(!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(base)||secret.length<32)throw Error('Private synchronization configuration missing');
  const response=UrlFetchApp.fetch(base+path,{method:'post',contentType:'application/json',headers:{Authorization:'Bearer '+secret},payload:JSON.stringify(data),muteHttpExceptions:true,followRedirects:false});
  if(response.getResponseCode()!==200)throw Error('Certificate sync HTTP '+response.getResponseCode());
  const result=JSON.parse(response.getContentText());if(result.ok!==true)throw Error('Certificate sync not confirmed');return result;
}
function mcCertSyncTimeline_(d){
  const out=[],n=mcCertSyncNorm_,put=x=>{if(x&&!out.includes(x))out.push(x);};
  if(/^(HAIR )?(RECIVED|RECEIVED)$/.test(n(d.hairReceived)))put('Hair received by Mamta Care');
  if(n(d.transit)==='IN TRANSIT')put('Hair in transit');
  if(/^RECEIVED AT FABRICATION CENT(ER|RE)$/.test(n(d.transit)))put('Received at fabrication centre');
  const maps={processing:{'UNDER PROCESSING':'Hair processing underway','PROCESSING COMPLETED':'Hair processing completed'},making:{'WIG MAKING IN PROGESS':'Wig making underway','WIG MAKING IN PROGRESS':'Wig making underway','WIG MAKING IN PROCESS':'Wig making underway','COMPLETED':'Wig making completed'},implantation:{'HAIR IMPLANTED INTO WIG':'Hair implanted into wig','HAIR IMPLANTATION':'Hair implantation underway'},completion:{'WIG COMPLETED':'Wig completed'},final:{COMPLETED:'Donation marked complete',DONATED:'Donation marked complete'}};
  for(const k of Object.keys(maps)){const v=n(d[k]);if(v.startsWith('ESTIMATED:'))put(d[k]);else put(maps[k][v]);}
  return out;
}
function mcCertSyncRun_(dryRun,scheduled){
  const lock=LockService.getUserLock();if(!lock.tryLock(1000))throw Error("Sync busy");
  try{
    const props=PropertiesService.getScriptProperties();
    const slot=String(Math.floor(Date.now()/120000));
    if(scheduled && props.getProperty('MC_CERT_SLOT')===slot){console.log('Interval already checked');return;}
    const master=SpreadsheetApp.openById(props.getProperty('CERT_MASTER_ID')).getSheetByName('Sheet1');
    if(!master||master.getLastColumn()<18)throw Error('Certificate master missing');
    const raw=master.getRange(1,1,Math.max(1,master.getLastRow()),18).getDisplayValues();
    if(mcCertSyncNorm_(raw[0][0])!=='CERTIFICATE ID'||mcCertSyncNorm_(raw[0][7])!=='STATUS'||mcCertSyncNorm_(raw[0][10])!=='TRANSIT STATUS')throw Error('Unexpected master schema');
    const regRows=[];
    for(const id of [props.getProperty('CERT_REG_ID'),props.getProperty('CERT_LEGACY_REG_ID')].filter(Boolean)){
      const tab=SpreadsheetApp.openById(id).getSheetByName('Form Responses 1');if(!tab)throw Error('Registration source missing');
      const data=tab.getRange(1,1,Math.max(1,tab.getLastRow()),15).getDisplayValues();
      if(mcCertSyncNorm_(data[0][12])!=='REGISTRATION ID'||mcCertSyncNorm_(data[0][13])!=='VERIFICATION STATUS')throw Error('Registration schema mismatch');
      regRows.push(...data.slice(1));
    }
    const facts=mcCertSyncRequest_('/facts',{}).facts,byFact=mcCertSyncGroup_(facts.map(x=>[x.id,x]),0),byReg=mcCertSyncGroup_(regRows,12),byMaster=mcCertSyncGroup_(raw.slice(1),0);
    const counts={verified:0,eligible:0,updated:0,skipped:0,missingMaster:0,published:0,unchanged:0,publishSkipped:0};
    for(const f of facts)if(f.verified&&f.certificate_generated&&!f.closed&&!byMaster.has(f.id))counts.missingMaster++;
    const eligible=[];
    for(let i=1;i<raw.length;i++){
      const row=raw[i],id=mcCertSyncNorm_(row[0]);if(mcCertSyncNorm_(row[7])!=='VERIFIED'||!id)continue;counts.verified++;
      const registrations=byReg.get(id)||[],fs=byFact.get(id)||[];
      const names=new Set(registrations.map(r=>mcCertSyncNorm_(r[1]))),phones=new Set(registrations.map(r=>mcCertSyncPhone_(r[2])));
      if(byMaster.get(id)?.length!==1||names.size!==1||!names.has(mcCertSyncNorm_(row[1]))||phones.size!==1||phones.has('')||fs.length>1){counts.skipped++;continue;}
      const phone=[...phones][0],f=fs[0]?.[1];
      if(f&&(f.closed||!f.verified||f.last4!==phone||mcCertSyncNorm_(f.name)!==mcCertSyncNorm_(row[1]))){counts.skipped++;continue;}
      if(registrations.length!==1 || !mcCertSyncNorm_(row[1]) || mcCertSyncNorm_(registrations[0][13])!=='VERIFIED'){counts.skipped++;continue;}
      counts.eligible++;
      eligible.push({r:i+1,id,last4:phone});
    }
    if(dryRun){console.log(JSON.stringify(counts));return counts;}
    const current=raw,records=[];
    for(const x of eligible){const row=current[x.r-1];if(!row||mcCertSyncNorm_(row[0])!==x.id||mcCertSyncNorm_(row[7])!=='VERIFIED'){counts.skipped++;continue;}
      const details={};mcCertSyncFields_.forEach((k,j)=>details[k]=String(row[j]||'').trim());details.id=x.id;
      records.push({id:x.id,last4:x.last4,details,timeline:mcCertSyncTimeline_(details)});
    }
    const saved=props.getProperties(), updates={};counts.cached=0;
    for(let i=0;i<records.length;i+=10){
      const batch=records.slice(i,i+10), key='MC_CERT_BATCH_'+i,hash=Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(batch),Utilities.Charset.UTF_8)), prev=JSON.parse(saved[key]||'{}');
      if(prev.hash===hash && Date.now()-prev.at<3600000){counts.cached+=batch.length;continue;}
      props.deleteProperty(key);
      const result=mcCertSyncRequest_('/publish',{records:batch});
      if(result.published+result.unchanged+result.skipped!==batch.length)throw Error('Incomplete batch');
      counts.published+=result.published;counts.unchanged+=result.unchanged;counts.publishSkipped+=result.skipped;
      if(!result.skipped)updates[key]=JSON.stringify({hash,at:Date.now()});
    }
    if(scheduled)updates.MC_CERT_SLOT=slot;
    if(Object.keys(updates).length)props.setProperties(updates);
    props.setProperty('CERT_SYNC_LAST_SUCCESS',new Date().toISOString());console.log(JSON.stringify(counts));return counts;
  }finally{lock.releaseLock();}
}
function mcCertSyncDryRun(){return mcCertSyncRun_(true);}
function mcCertSyncTick(e){return mcCertSyncRun_(false,!!e);}
function mcCertSyncEdited(e){if(e&&e.range&&e.range.getSheet().getName()==='Sheet1'&&e.range.getColumn()<=18&&e.range.getLastRow()>=2)return mcCertSyncTick();}
function mcCertSyncInstall(){
  const p=PropertiesService.getScriptProperties();
  const preflight=mcCertSyncDryRun();if(preflight.ok===false||preflight.eligible===0)throw Error('Dry run not ready');
  const ss=SpreadsheetApp.openById(p.getProperty('CERT_MASTER_ID'));
  for(const trigger of ScriptApp.getProjectTriggers())if(['mcCertSyncTick','mcCertSyncEdited'].includes(trigger.getHandlerFunction()))ScriptApp.deleteTrigger(trigger);
  ScriptApp.newTrigger('mcCertSyncTick').timeBased().everyMinutes(1).create();
  ScriptApp.newTrigger('mcCertSyncEdited').forSpreadsheet(ss).onEdit().create();
  return mcCertSyncTick();
}
