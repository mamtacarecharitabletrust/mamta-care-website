import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {reservePickup,finishPickup} from '../cloudflare/confirmed-pickup-mail.mjs';

test('only new confirmed pickups produce a receipt, once per donor',async()=>{
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec(`CREATE TABLE donors(id TEXT,registration_id TEXT,email TEXT);
 CREATE TABLE mcct_staff_hand_collections(id TEXT,donor_id TEXT,collected_at INTEGER,status TEXT);
 CREATE TABLE mcct_hand_collections(id TEXT,donor_id TEXT,collected_at INTEGER,status TEXT);
 CREATE TABLE mcct_hand_collection_cancellations(handover_id TEXT);
 CREATE TABLE mc_donor_recycle(donor_id TEXT);`);
 sqlite.exec(readFileSync(new URL('../cloudflare/migrations/confirmed-pickup-mail.sql',import.meta.url),'utf8'));
 sqlite.exec(`UPDATE mc_pickup_mail_config SET start_at=2;
 INSERT INTO donors VALUES ('a','TEST-A','a@example.test'),('b','TEST-B','b@example.test'),('c','TEST-C','c@example.test'),('d','TEST-D','d@example.test');
 INSERT INTO mcct_staff_hand_collections VALUES ('1','a',2,'collected'),('2','c',1,'received_at_center');
 INSERT INTO mcct_hand_collections VALUES ('3','b',3,'collected'),('4','d',0,'assigned'),('5','a',4,'in_transit');`);
 const db={
   prepare(sql){return {bind(...args){const s=sqlite.prepare(sql);return {
     first:()=>s.get(...args),run:()=>({meta:s.run(...args)}),all:()=>({results:s.all(...args)})
   }}}},
   batch([insert,lookup]){sqlite.exec('BEGIN');try{const rows=[insert.run(),lookup.all()];sqlite.exec('COMMIT');return rows}catch(error){sqlite.exec('ROLLBACK');throw error}}
 };
 const jobs=await Promise.all([reservePickup(db),reservePickup(db),reservePickup(db)]);
 assert.deepEqual(jobs.map(j=>j?.channel),['staff','volunteer',undefined]);
 const sent=[];
 const context={Utilities:{formatDate:()=> '21 Dec 2026, 07:00 PM'},PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'fixture'})},MailApp:{getRemainingDailyQuota:()=>1,sendEmail:m=>sent.push(m)}};
 vm.createContext(context);
 vm.runInContext(readFileSync(new URL('../apps-script/MamtaPickupAcknowledgement.gs',import.meta.url),'utf8'),context);
 for(const job of jobs.filter(Boolean)){
   context.mcPickupRelay_=(_token,data)=>data.op==='pickup-pull'?{job}:{ok:data.id===job.id&&data.state==='SENT'};
   context.mcSendConfirmedPickup();
   assert.equal(await finishPickup(db,job.id,'SENT'),true);
   assert.equal(await finishPickup(db,job.id,'UNKNOWN'),false);
 }
 assert.deepEqual(sent.map(m=>m.to),['a@example.test','b@example.test']);
 assert.match(sent[0].body,/staff member/);
 assert.match(sent[1].body,/volunteer/);
 assert.equal(await reservePickup(db),null);
 sqlite.close();
});

