const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'leaderboard.db');
const db = new sqlite3.Database(dbPath);

console.log('Initializing database...');

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      player_name TEXT NOT NULL,
      score INTEGER NOT NULL,
      level_reached INTEGER NOT NULL,
      timestamp INTEGER NOT NULL,
      wallet_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating table:', err);
    } else {
      console.log('✅ Scores table created successfully');
    }
  });

  // Create player_sessions table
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
      console.log('✅ Player sessions table created successfully');
    }
  });

  // Create admin_actions table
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
      console.log('✅ Admin actions table created successfully');
    }
  });

  const sampleData = [
    ['MARIO', 15000, 3, Date.now()],
    ['LUIGI', 12500, 2, Date.now()],
    ['PEACH', 10000, 2, Date.now()],
    ['TOAD', 8500, 1, Date.now()],
    ['BOWSER', 7000, 1, Date.now()]
  ];

  const stmt = db.prepare(`
    INSERT INTO scores (player_name, score, level_reached, timestamp)
    VALUES (?, ?, ?, ?)
  `);

  sampleData.forEach(data => {
    stmt.run(data, (err) => {
      if (err) {
        console.error('Error inserting sample data:', err);
      }
    });
  });

  stmt.finalize(() => {
    console.log('✅ Sample data inserted');
    console.log('Database initialization complete!');
    db.close();
  });
});