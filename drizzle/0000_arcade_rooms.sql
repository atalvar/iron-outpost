CREATE TABLE rooms (
  code TEXT PRIMARY KEY NOT NULL,
  host_token TEXT NOT NULL,
  guest_token TEXT,
  guest_id TEXT,
  host_seen INTEGER NOT NULL,
  guest_seen INTEGER NOT NULL DEFAULT 0,
  expires INTEGER NOT NULL,
  offer TEXT,
  answer TEXT,
  snapshot TEXT,
  guest_input TEXT
);
--> statement-breakpoint
CREATE INDEX rooms_expiry ON rooms(expires);
