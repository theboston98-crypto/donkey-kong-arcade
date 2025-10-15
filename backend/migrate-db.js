const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'leaderboard.db');
const db = new sqlite3.Database(dbPath);

console.log('Running database migration...');

db.serialize(() => {
  // Add wallet_address column to scores table if it doesn't exist
  db.run(`
    ALTER TABLE scores ADD COLUMN wallet_address TEXT
  `, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Error adding wallet_address column:', err);
    } else {
      console.log('✅ wallet_address column added to scores table');
    }
  });

  // Create player_sessions table if it doesn't exist
  db.run(`
    CREATE TABLE IF NOT EXISTS player_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      player_name TEXT,
      wallet_address TEXT,
      login_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      logout_time DATETIME,
      session_duration REAL,
      ip_address TEXT,
      user_agent TEXT,
      games_played INTEGER DEFAULT 0,
      total_score INTEGER DEFAULT 0
    )
  `, (err) => {
    if (err) {
      console.error('Error creating player_sessions table:', err);
    } else {
      console.log('✅ Player sessions table created');
    }
  });

  // Create admin_actions table if it doesn't exist
  db.run(`
    CREATE TABLE IF NOT EXISTS admin_actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action_type TEXT NOT NULL,
      target_id TEXT,
      old_value TEXT,
      new_value TEXT,
      admin_ip TEXT,
      description TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating admin_actions table:', err);
    } else {
      console.log('✅ Admin actions table created');
    }
  });

  // For existing records where player_name looks like a wallet address (contains ...)
  // try to extract and store the full wallet address
  db.all("SELECT id, player_name FROM scores WHERE player_name LIKE '%...%' AND wallet_address IS NULL", (err, rows) => {
    if (err) {
      console.error('Error querying existing scores:', err);
      return;
    }

    console.log(`Found ${rows.length} records with abbreviated wallet addresses`);
    
    rows.forEach(row => {
      // These are abbreviated addresses, we can't recover the full address
      // but we can mark them as unknown for admin clarity
      const stmt = db.prepare("UPDATE scores SET wallet_address = 'Unknown (pre-migration)' WHERE id = ?");
      stmt.run(row.id, (updateErr) => {
        if (updateErr) {
          console.error(`Error updating record ${row.id}:`, updateErr);
        }
      });
      stmt.finalize();
    });
  });

  console.log('Migration completed!');
  db.close();
});