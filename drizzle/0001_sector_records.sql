ALTER TABLE rooms ADD COLUMN host_name TEXT;
--> statement-breakpoint
ALTER TABLE rooms ADD COLUMN guest_name TEXT;
--> statement-breakpoint
CREATE TABLE sector_records (
  mode TEXT NOT NULL CHECK(mode IN ('solo','coop')),
  sector INTEGER NOT NULL,
  entrant_key TEXT NOT NULL,
  display_name TEXT NOT NULL,
  clear_ms INTEGER NOT NULL,
  score INTEGER NOT NULL,
  recorded_at INTEGER NOT NULL,
  PRIMARY KEY (mode, sector, entrant_key)
);
--> statement-breakpoint
CREATE INDEX sector_records_rank ON sector_records(mode, sector, clear_ms, score DESC, recorded_at);
