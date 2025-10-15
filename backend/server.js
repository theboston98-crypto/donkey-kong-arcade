const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { PublicKey } = require('@solana/web3.js');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, 'leaderboard.db');
const db = new sqlite3.Database(dbPath);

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
  `);
});

// Endpoint for Solana wallet validation
app.post('/api/validate-wallet', (req, res) => {
  const { address, allowPDA = false } = req.body;
  
  if (!address) {
    return res.status(400).json({ 
      ok: false, 
      reason: "Wallet address required" 
    });
  }

  // Quick syntax check with Base58 regex
  const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  if (!base58Regex.test(address)) {
    return res.status(400).json({ 
      ok: false, 
      reason: "Expected Base58 format for Solana address" 
    });
  }

  // Block addresses containing "pump" (case insensitive)
  if (address.toLowerCase().includes('pump')) {
    return res.status(400).json({ 
      ok: false, 
      reason: "Pump Fun token address not allowed. Enter your personal wallet" 
    });
  }

  try {
    // Attempt to create new PublicKey(address)
    const publicKey = new PublicKey(address);
    
    // Verify that publicKey.toBuffer().length === 32
    const buffer = publicKey.toBuffer();
    if (buffer.length !== 32) {
      return res.status(400).json({ 
        ok: false, 
      reason: "Solana address with invalid length" 
      });
    }

    // On-curve check (optional, configurable)
    if (!allowPDA && !PublicKey.isOnCurve(publicKey.toBuffer())) {
      return res.status(400).json({ 
        ok: false, 
        reason: "Valid address but not controllable by wallet (PDA?)" 
      });
    }

    // All good
    return res.status(200).json({ 
      ok: true, 
      address: address 
    });

  } catch (error) {
    return res.status(400).json({ 
      ok: false, 
      reason: "Invalid Solana address" 
    });
  }
});

app.post('/api/scores', (req, res) => {
  const { player_name, score, level_reached, timestamp, wallet_address } = req.body;
  
  if (!player_name || typeof score !== 'number' || typeof level_reached !== 'number') {
    return res.status(400).json({ error: 'Missing or invalid required fields' });
  }

  if (player_name.length > 50) {
    return res.status(400).json({ error: 'Player name too long (max 50 characters)' });
  }

  // First, check if player already exists and get their best score
  db.get(`
    SELECT id, score as best_score, level_reached as best_level 
    FROM scores 
    WHERE player_name = ? 
    ORDER BY score DESC 
    LIMIT 1
  `, [player_name], (err, existingPlayer) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }

    const currentTimestamp = timestamp || Date.now();

    if (existingPlayer) {
      // Player exists - check if new score is better
      if (score > existingPlayer.best_score || 
          (score === existingPlayer.best_score && level_reached > existingPlayer.best_level)) {
        // New score is better - update existing record
        const updateStmt = db.prepare(`
          UPDATE scores 
          SET score = ?, level_reached = ?, timestamp = ?, wallet_address = ?, created_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `);
        
        updateStmt.run([score, level_reached, currentTimestamp, wallet_address, existingPlayer.id], function(err) {
          if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ error: 'Database error' });
          }
          
          console.log(`🎮 Updated high score for ${player_name}: ${existingPlayer.best_score} → ${score}`);
          res.status(200).json({ 
            message: 'High score updated successfully',
            id: existingPlayer.id,
            improved: true,
            previous_score: existingPlayer.best_score,
            new_score: score
          });
        });
        
        updateStmt.finalize();
      } else {
        // New score is not better - just acknowledge without updating
        console.log(`🎮 Score submitted for ${player_name}: ${score} (not a new high score: ${existingPlayer.best_score})`);
        res.status(200).json({ 
          message: 'Score recorded - not a new high score',
          id: existingPlayer.id,
          improved: false,
          current_best: existingPlayer.best_score,
          submitted_score: score
        });
      }
    } else {
      // Player doesn't exist - create new record
      const insertStmt = db.prepare(`
        INSERT INTO scores (player_name, score, level_reached, timestamp, wallet_address)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      insertStmt.run([player_name, score, level_reached, currentTimestamp, wallet_address], function(err) {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Database error' });
        }
        
        console.log(`🎮 New player ${player_name} added with score: ${score}`);
        res.status(201).json({ 
          message: 'New player score submitted successfully',
          id: this.lastID,
          improved: true,
          new_player: true,
          new_score: score
        });
      });
      
      insertStmt.finalize();
    }
  });
});

app.get('/api/leaderboard', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const include_ids = req.query.include_ids === 'true';
  
  const selectFields = include_ids 
    ? 'id, player_name, score, level_reached, created_at, wallet_address'
    : 'player_name, score, level_reached, created_at, wallet_address';
  
  // Get only the best score for each player using a window function approach
  const query = include_ids 
    ? `SELECT id, player_name, score, level_reached, created_at, wallet_address
       FROM (
         SELECT id, player_name, score, level_reached, created_at, wallet_address,
                ROW_NUMBER() OVER (PARTITION BY player_name ORDER BY score DESC, level_reached DESC, created_at ASC) as rn
         FROM scores
       ) ranked
       WHERE rn = 1
       ORDER BY score DESC, level_reached DESC, created_at ASC 
       LIMIT ?`
    : `SELECT player_name, score, level_reached, created_at, wallet_address
       FROM (
         SELECT player_name, score, level_reached, created_at, wallet_address,
                ROW_NUMBER() OVER (PARTITION BY player_name ORDER BY score DESC, level_reached DESC, created_at ASC) as rn
         FROM scores
       ) ranked
       WHERE rn = 1
       ORDER BY score DESC, level_reached DESC, created_at ASC 
       LIMIT ?`;
  
  db.all(query, [limit], (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json({ leaderboard: rows });
  });
});

app.get('/api/stats', (req, res) => {
  // Get stats from best scores per player to avoid counting duplicates
  db.get(`
    SELECT 
      COUNT(DISTINCT player_name) as total_games,
      MAX(score) as highest_score,
      AVG(best_scores.score) as average_score,
      MAX(level_reached) as highest_level,
      COUNT(DISTINCT player_name) as unique_players
    FROM (
      SELECT 
        player_name,
        MAX(score) as score,
        MAX(level_reached) as level_reached
      FROM scores
      GROUP BY player_name
    ) as best_scores
  `, (err, row) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json(row);
  });
});

// API for personal statistics by wallet address
app.get('/api/stats/personal', (req, res) => {
  const walletAddress = req.query.wallet;
  
  if (!walletAddress) {
    return res.status(400).json({ error: 'Wallet address required' });
  }
  
  db.get(`
    SELECT 
      COUNT(*) as total_games,
      MAX(score) as highest_score,
      AVG(score) as average_score,
      MAX(level_reached) as highest_level,
      COUNT(CASE WHEN DATE(created_at) = DATE('now') THEN 1 END) as games_today
    FROM scores
    WHERE wallet_address = ?
  `, [walletAddress], (err, row) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (row.total_games === 0) {
      return res.json({
        total_games: 0,
        highest_score: 0,
        average_score: 0,
        highest_level: 0,
        games_today: 0
      });
    }
    
    res.json(row);
  });
});

// API for advanced statistics
app.get('/api/player/:name', (req, res) => {
  const playerName = req.params.name;
  
  db.all(`
    SELECT 
      score,
      level_reached,
      created_at,
      ROW_NUMBER() OVER (ORDER BY score DESC) as rank
    FROM scores 
    WHERE LOWER(player_name) = LOWER(?)
    ORDER BY score DESC
    LIMIT 10
  `, [playerName], (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Player not found' });
    }
    
    db.get(`
      SELECT 
        COUNT(*) as total_games,
        MAX(score) as best_score,
        AVG(score) as avg_score,
        MAX(level_reached) as best_level,
        MIN(score) as worst_score
      FROM scores 
      WHERE LOWER(player_name) = LOWER(?)
    `, [playerName], (err, stats) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      
      res.json({
        player_name: playerName,
        stats: stats,
        recent_games: rows
      });
    });
  });
});

// API for daily leaderboard
app.get('/api/leaderboard/daily', (req, res) => {
  db.all(`
    SELECT 
      player_name, 
      MAX(score) as score, 
      MAX(level_reached) as level_reached,
      MAX(created_at) as created_at
    FROM scores 
    WHERE DATE(created_at) = DATE('now')
    GROUP BY player_name
    ORDER BY score DESC 
    LIMIT 20
  `, (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json({ leaderboard: rows, type: 'daily' });
  });
});

// API for weekly leaderboard
app.get('/api/leaderboard/weekly', (req, res) => {
  db.all(`
    SELECT 
      player_name, 
      MAX(score) as score, 
      MAX(level_reached) as level_reached,
      MAX(created_at) as created_at
    FROM scores 
    WHERE DATE(created_at) >= DATE('now', '-7 days')
    GROUP BY player_name
    ORDER BY score DESC 
    LIMIT 20
  `, (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json({ leaderboard: rows, type: 'weekly' });
  });
});

// ================================
// ADMIN DASHBOARD API ENDPOINTS
// ================================

// Player session tracking
app.post('/api/player-login', (req, res) => {
  const { player_name, wallet_address } = req.body;
  const ip_address = req.ip || req.connection.remoteAddress;
  const user_agent = req.get('User-Agent');
  
  const stmt = db.prepare(`
    INSERT INTO player_sessions (player_name, wallet_address, ip_address, user_agent)
    VALUES (?, ?, ?, ?)
  `);
  
  stmt.run([player_name, wallet_address, ip_address, user_agent], function(err) {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json({ 
      message: 'Login tracked',
      session_id: this.lastID 
    });
  });
  
  stmt.finalize();
});

// Alternative endpoint for player login tracking (client compatibility)
app.post('/api/player/login', (req, res) => {
  const { wallet_address, user_agent, timestamp } = req.body;
  const ip_address = req.ip || req.connection.remoteAddress;
  
  // Use the abbreviated wallet as player name
  function abbreviateWallet(wallet) {
    if (!wallet) return 'Guest';
    if (wallet.length < 8) return wallet;
    return wallet.slice(0, 4) + '...' + wallet.slice(-4);
  }
  
  const player_name = abbreviateWallet(wallet_address);
  
  const stmt = db.prepare(`
    INSERT INTO player_sessions (player_name, wallet_address, ip_address, user_agent)
    VALUES (?, ?, ?, ?)
  `);
  
  stmt.run([player_name, wallet_address, ip_address, user_agent || req.get('User-Agent')], function(err) {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    console.log(`🎮 Player login tracked: ${player_name} (${wallet_address}) from ${ip_address}`);
    
    res.json({ 
      success: true,
      message: 'Login tracked successfully',
      session_id: this.lastID,
      player_name: player_name
    });
  });
  
  stmt.finalize();
});

// Update session on game end
app.post('/api/player-logout', (req, res) => {
  const { session_id, games_played, total_score } = req.body;
  
  db.run(`
    UPDATE player_sessions 
    SET logout_time = CURRENT_TIMESTAMP,
        session_duration = (julianday(CURRENT_TIMESTAMP) - julianday(login_time)) * 24 * 60,
        games_played = ?,
        total_score = ?
    WHERE id = ?
  `, [games_played || 0, total_score || 0, session_id], function(err) {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json({ message: 'Session updated' });
  });
});

// Admin dashboard overview
app.get('/api/admin/overview', (req, res) => {
  const queries = [
    // Total players
    'SELECT COUNT(DISTINCT player_name) as total_players FROM scores',
    // Today's logins
    'SELECT COUNT(*) as todays_logins FROM player_sessions WHERE DATE(login_time) = DATE("now")',
    // Active sessions (no logout time)
    'SELECT COUNT(*) as active_sessions FROM player_sessions WHERE logout_time IS NULL',
    // Total games played today
    'SELECT SUM(games_played) as games_today FROM player_sessions WHERE DATE(login_time) = DATE("now")',
    // Average session duration
    'SELECT AVG(session_duration) as avg_session_duration FROM player_sessions WHERE session_duration IS NOT NULL'
  ];
  
  let results = {};
  let completed = 0;
  
  queries.forEach((query, index) => {
    db.get(query, (err, row) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      
      Object.assign(results, row);
      completed++;
      
      if (completed === queries.length) {
        res.json(results);
      }
    });
  });
});

// Get all players with detailed stats
app.get('/api/admin/players', (req, res) => {
  const limit = parseInt(req.query.limit) || 100;
  const offset = parseInt(req.query.offset) || 0;
  
  db.all(`
    SELECT 
      p.player_name,
      p.wallet_address,
      COUNT(DISTINCT s.id) as total_games,
      MAX(s.score) as best_score,
      AVG(s.score) as avg_score,
      SUM(s.score) as total_score,
      MAX(s.level_reached) as best_level,
      MAX(s.created_at) as last_game,
      COUNT(DISTINCT ps.id) as login_sessions,
      MAX(ps.login_time) as last_login,
      AVG(ps.session_duration) as avg_session_duration
    FROM (
      SELECT DISTINCT player_name, wallet_address 
      FROM scores 
      WHERE player_name IS NOT NULL
    ) p
    LEFT JOIN scores s ON p.player_name = s.player_name
    LEFT JOIN player_sessions ps ON p.player_name = ps.player_name
    GROUP BY p.player_name, p.wallet_address
    ORDER BY MAX(s.score) DESC
    LIMIT ? OFFSET ?
  `, [limit, offset], (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json({ players: rows, limit, offset });
  });
});

// Get player sessions history
app.get('/api/admin/sessions', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const player_name = req.query.player_name;
  
  let query = `
    SELECT 
      id, player_name, wallet_address, login_time, logout_time, 
      session_duration, ip_address, games_played, total_score
    FROM player_sessions
  `;
  let params = [];
  
  if (player_name) {
    query += ' WHERE player_name = ?';
    params.push(player_name);
  }
  
  query += ' ORDER BY login_time DESC LIMIT ?';
  params.push(limit);
  
  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json({ sessions: rows });
  });
});

// Edit player score
app.put('/api/admin/score/:id', (req, res) => {
  const scoreId = req.params.id;
  const { score, level_reached, player_name } = req.body;
  const admin_ip = req.ip || req.connection.remoteAddress;
  
  // First get the old values for logging
  db.get('SELECT * FROM scores WHERE id = ?', [scoreId], (err, oldScore) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!oldScore) {
      return res.status(404).json({ error: 'Score not found' });
    }
    
    // Update the score
    db.run(`
      UPDATE scores 
      SET score = ?, level_reached = ?, player_name = ?
      WHERE id = ?
    `, [score, level_reached, player_name, scoreId], function(err) {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      
      // Log the admin action
      db.run(`
        INSERT INTO admin_actions (action_type, target_id, old_value, new_value, admin_ip, description)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        'EDIT_SCORE',
        scoreId,
        JSON.stringify({ score: oldScore.score, level_reached: oldScore.level_reached, player_name: oldScore.player_name }),
        JSON.stringify({ score, level_reached, player_name }),
        admin_ip,
        `Score edited for player ${player_name}`
      ]);
      
      res.json({ message: 'Score updated successfully' });
    });
  });
});

// Delete player score
app.delete('/api/admin/score/:id', (req, res) => {
  const scoreId = req.params.id;
  const admin_ip = req.ip || req.connection.remoteAddress;
  
  // First get the score for logging
  db.get('SELECT * FROM scores WHERE id = ?', [scoreId], (err, score) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!score) {
      return res.status(404).json({ error: 'Score not found' });
    }
    
    // Delete the score
    db.run('DELETE FROM scores WHERE id = ?', [scoreId], function(err) {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      
      // Log the admin action
      db.run(`
        INSERT INTO admin_actions (action_type, target_id, old_value, admin_ip, description)
        VALUES (?, ?, ?, ?, ?)
      `, [
        'DELETE_SCORE',
        scoreId,
        JSON.stringify(score),
        admin_ip,
        `Score deleted for player ${score.player_name}`
      ]);
      
      res.json({ message: 'Score deleted successfully' });
    });
  });
});

// Get admin actions log
app.get('/api/admin/actions', (req, res) => {
  const limit = parseInt(req.query.limit) || 100;
  
  db.all(`
    SELECT * FROM admin_actions 
    ORDER BY timestamp DESC 
    LIMIT ?
  `, [limit], (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json({ actions: rows });
  });
});

// API to delete all player data
app.delete('/api/admin/reset-all', (req, res) => {
  const admin_ip = req.ip || req.connection.remoteAddress;
  
  db.serialize(() => {
    let totalDeleted = 0;
    
    // Delete all scores
    db.run('DELETE FROM scores', function(err) {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      totalDeleted += this.changes;
      
      // Delete all sessions
      db.run('DELETE FROM player_sessions', function(err) {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Database error' });
        }
        totalDeleted += this.changes;
        
        // Log admin action
        db.run(`
          INSERT INTO admin_actions (action_type, old_value, admin_ip, description)
          VALUES (?, ?, ?, ?)
        `, [
          'RESET_ALL_DATA',
          JSON.stringify({ scores_deleted: totalDeleted - this.changes, sessions_deleted: this.changes }),
          admin_ip,
          'All player data deleted - complete database reset'
        ]);
        
        console.log('🗑️  Complete reset - all player data deleted');
        res.json({ 
          message: 'All player data deleted successfully',
          scores_deleted: totalDeleted - this.changes,
          sessions_deleted: this.changes,
          total_deleted: totalDeleted
        });
      });
    });
  });
});

// API to reset only scores (development only)
app.delete('/api/reset', (req, res) => {
  db.run('DELETE FROM scores', function(err) {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    console.log('🗑️  Database reset - all scores deleted');
    res.json({ 
      message: 'Database reset successfully',
      deleted_rows: this.changes 
    });
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Leaderboard API: http://localhost:${PORT}/api/leaderboard`);
  console.log(`❤️  Health check: http://localhost:${PORT}/health`);
});