// Search the recovered, public post-office catalog, never inferred collection coverage.
export const DIRECTORY_COUNTS={pins:19586,offices:165625,states:36};
export const normalizePlace=value=>String(value??"").normalize("NFKC").toLocaleLowerCase("en-IN").replace(/[^\p{L}\p{M}\p{N}]+/gu," ").trim();
const alias={bangalore:"bengaluru",bombay:"mumbai",madras:"chennai",calcutta:"kolkata",vizag:"visakhapatnam",gurgaon:"gurugram",mysore:"mysuru",orissa:"odisha","new delhi":"new delhi","హైదరాబాద్":"hyderabad","సికింద్రాబాద్":"secunderabad","విజయవాడ":"vijayawada","విశాఖపట్నం":"visakhapatnam","గుంటూరు":"guntur","హैदराबाद":"hyderabad","हैदराबाद":"hyderabad","बेंगलुरु":"bengaluru","मुंबई":"mumbai","चेन्नई":"chennai","कोलकाता":"kolkata","दिल्ली":"delhi","ಬೆಂಗಳೂರು":"bengaluru","சென்னை":"chennai","კోల్కతా":"kolkata"};
export function parsePostalDirectory(raw){
 const rows=[],pins=new Map(),states=new Set();let offices=0;
 for(const line of raw.trim().split("\n")){
  const [pin,district,state,...names]=line.replace(/\r$/,"").split("|");
  if(!/^[1-9]\d{5}$/.test(pin)||!names.length)continue;
  const row={pin,district,state,names,dk:normalizePlace(district),sk:normalizePlace(state),keys:names.map(normalizePlace)};
  rows.push(row);if(state)states.add(state);offices+=names.length;
  if(!pins.has(pin))pins.set(pin,[]);pins.get(pin).push(row);
 }
 if(pins.size!==DIRECTORY_COUNTS.pins||offices!==DIRECTORY_COUNTS.offices||states.size!==DIRECTORY_COUNTS.states)throw Error("Incomplete national postal directory");
 return {rows,pins,states:[...states].sort((a,b)=>a.localeCompare(b)),offices};
}
export function searchPostalDirectory(db,rawQuery="",state=""){
 const key=normalizePlace(rawQuery),q=alias[key]||key;
 if(!db||(!state&&q.length<2))return [];
 const result=[];
 for(const row of /^\d{6}$/.test(q)?(db.pins.get(q)||[]):db.rows){
  if(state&&row.state!==state)continue;
  let score=0,idx=-1;
  if(!q)score=4;
  else if(row.pin===q)score=0;
  else if(row.pin.startsWith(q))score=2;
  else if((idx=row.keys.indexOf(q))>=0)score=0;
  else if(row.dk===q||row.sk===q)score=1;
  else if((idx=row.keys.findIndex(name=>name.startsWith(q)))>=0)score=2;
  else if(row.dk.startsWith(q)||row.sk.startsWith(q))score=3;
  else if(q.length>=3&&((idx=row.keys.findIndex(name=>name.includes(q)))>=0||row.dk.includes(q)||row.sk.includes(q)))score=4;
  else continue;
  result.push({row,score,name:row.names[Math.max(0,idx)]});
 }
 return result.sort((a,b)=>a.score-b.score||a.row.pin.localeCompare(b.row.pin)||a.name.localeCompare(b.name));
}
export function postOfficesForPin(db,pin){
 return (db?.pins.get(pin)||[]).flatMap(row=>row.names.map(name=>({name,pin,district:row.district,state:row.state})));
}
