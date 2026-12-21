// Called only by the authenticated Google relay, after its bearer check.
const candidates = `
  SELECT id,donor_id,collected_at,'staff' AS channel
  FROM mcct_staff_hand_collections
  WHERE status IN ('collected','in_transit','received_at_center')
  UNION ALL
  SELECT h.id,h.donor_id,h.collected_at,'volunteer' AS channel
  FROM mcct_hand_collections h
  WHERE h.status IN ('collected','in_transit','received_at_center')
    AND NOT EXISTS (SELECT 1 FROM mcct_hand_collection_cancellations x WHERE x.handover_id=h.id)
`;

export async function reservePickup(db) {
  const id=crypto.randomUUID();
  const result=await db.batch([
    db.prepare(`INSERT INTO mc_pickup_mail(id,donor_id,collection_id,channel,state,updated_at)
      SELECT ?,c.donor_id,c.id,c.channel,'RESERVED',unixepoch()
      FROM (${candidates}) c JOIN donors d ON d.id=c.donor_id
      JOIN mc_pickup_mail_config cfg ON cfg.id=1
      WHERE c.collected_at BETWEEN cfg.start_at AND unixepoch()
        AND length(trim(d.registration_id))>0 AND trim(d.email) LIKE '%_@_%._%'
        AND NOT EXISTS (SELECT 1 FROM mc_donor_recycle r WHERE r.donor_id=d.id)
        AND NOT EXISTS (SELECT 1 FROM mc_pickup_mail m WHERE m.donor_id=d.id)
      ORDER BY c.collected_at,c.id LIMIT 1`).bind(id),
    db.prepare(`SELECT m.id,m.channel,d.email AS recipient,d.registration_id AS registration,c.collected_at
      FROM mc_pickup_mail m JOIN donors d ON d.id=m.donor_id
      JOIN (${candidates}) c ON c.id=m.collection_id AND c.channel=m.channel AND c.donor_id=m.donor_id
      WHERE m.id=?`).bind(id)
  ]);
  return result[1].results[0]??null;
}

export async function finishPickup(db,id,state) {
  if (!['SENT','FAILED','UNKNOWN'].includes(state)||typeof id!=='string') return false;
  const r=await db.prepare(`UPDATE mc_pickup_mail SET state=?,updated_at=unixepoch()
    WHERE id=? AND state='RESERVED'`).bind(state,id).run();
  if(r.meta.changes===1)return true;
  return !!await db.prepare('SELECT 1 FROM mc_pickup_mail WHERE id=? AND state=?').bind(id,state).first();
}
