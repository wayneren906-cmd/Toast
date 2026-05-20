CREATE TABLE IF NOT EXISTS mindmaps (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  title TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);
