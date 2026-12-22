-- Record the rollout boundary once. Historical pickups never generate mail.
CREATE TABLE IF NOT EXISTS mc_pickup_mail_config (
  id INTEGER PRIMARY KEY CHECK (id=1),
  start_at INTEGER NOT NULL
);
INSERT OR IGNORE INTO mc_pickup_mail_config VALUES (1,unixepoch()+1);

CREATE TABLE IF NOT EXISTS mc_pickup_mail (
  id TEXT PRIMARY KEY,
  donor_id TEXT NOT NULL UNIQUE,
  collection_id TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('staff','volunteer')),
  state TEXT NOT NULL CHECK (state IN ('RESERVED','SENT','FAILED','UNKNOWN')),
  updated_at INTEGER NOT NULL
);
