-- Optional SQLite schema for a future, separately consented validation set.
-- Never run by the public client. Store redacted, rights-cleared observations only.
PRAGMA foreign_keys = ON;
CREATE TABLE batches (
  id TEXT PRIMARY KEY,
  distillery TEXT NOT NULL, bottler TEXT NOT NULL, lot TEXT NOT NULL,
  cask_ref TEXT, distilled_year INTEGER,
  UNIQUE(distillery,bottler,lot)
);
CREATE TABLE bottles (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL REFERENCES batches(id),
  serial TEXT NOT NULL, consent_ref TEXT NOT NULL,
  UNIQUE(batch_id,serial)
);
CREATE TABLE observations (
  bottle_id TEXT NOT NULL REFERENCES bottles(id) ON DELETE CASCADE,
  version INTEGER NOT NULL CHECK(version > 0),
  observed_utc TEXT NOT NULL, rule_version TEXT NOT NULL,
  preview TEXT CHECK(preview IN ('A','S','hold')),
  photo_estimate INTEGER CHECK(photo_estimate BETWEEN 1 AND 10),
  cap_consistency REAL, fill_offset REAL, label_consistency REAL, body_consistency REAL,
  redacted_evidence_refs TEXT NOT NULL,
  PRIMARY KEY(bottle_id,version)
);
CREATE TABLE inspections (
  bottle_id TEXT NOT NULL, version INTEGER NOT NULL,
  reviewer_code TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('first','second','adjudicator')),
  inspected_utc TEXT NOT NULL, reference_batch TEXT NOT NULL,
  seal INTEGER NOT NULL CHECK(seal BETWEEN 1 AND 4),
  fill INTEGER NOT NULL CHECK(fill BETWEEN 0 AND 3),
  label INTEGER NOT NULL CHECK(label BETWEEN 0 AND 2),
  glass INTEGER NOT NULL CHECK(glass BETWEEN 0 AND 1),
  PRIMARY KEY(bottle_id,version,role), UNIQUE(bottle_id,version,reviewer_code),
  FOREIGN KEY(bottle_id,version) REFERENCES observations(bottle_id,version) ON DELETE CASCADE
);
