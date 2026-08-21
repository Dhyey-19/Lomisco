const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET } = require('../middleware/authMiddleware');

// Generate JWT token with custom expiration
function generateToken(userId, rememberMe) {
  const expiresIn = rememberMe ? '30d' : '24h';
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn });
}

// User Registration
exports.register = async (req, res) => {
  try {
    const { username, email, password, fullName, rememberMe } = req.body;

    if (!username || !email || !password || !fullName) {
      return res.status(400).json({
        success: false,
        message: 'All fields (username, email, password, fullName) are required.'
      });
    }

    if (username.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Username must be at least 3 characters long.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    // Check if username or email already exists
    const checkStmt = db.prepare('SELECT id, username, email FROM users WHERE username = ? OR email = ?');
    const existing = checkStmt.get(username.trim().toLowerCase(), email.trim().toLowerCase());

    if (existing) {
      if (existing.username.toLowerCase() === username.trim().toLowerCase()) {
        return res.status(409).json({ success: false, message: 'Username is already taken.' });
      }
      if (existing.email.toLowerCase() === email.trim().toLowerCase()) {
        return res.status(409).json({ success: false, message: 'Email is already registered.' });
      }
    }

    // Hash password
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    // Default avatar
    const avatar = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(username)}`;

    const insertStmt = db.prepare(`
      INSERT INTO users (username, email, password_hash, full_name, avatar, role, last_login)
      VALUES (?, ?, ?, ?, ?, 'User', CURRENT_TIMESTAMP)
    `);

    insertStmt.run(
      username.trim().toLowerCase(),
      email.trim().toLowerCase(),
      passwordHash,
      fullName.trim(),
      avatar
    );

    // Fetch newly created user
    const newUserStmt = db.prepare('SELECT id, username, email, full_name, role, avatar, created_at, last_login FROM users WHERE username = ?');
    const user = newUserStmt.get(username.trim().toLowerCase());

    const token = generateToken(user.id, rememberMe);

    // Record session
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + (rememberMe ? 30 : 1));
    
    const sessionStmt = db.prepare('INSERT INTO sessions (user_id, token, remember_me, expires_at) VALUES (?, ?, ?, ?)');
    sessionStmt.run(user.id, token, rememberMe ? 1 : 0, expiryDate.toISOString());

    // Record activity
    const actStmt = db.prepare('INSERT INTO activities (user_id, title, description, type, status) VALUES (?, ?, ?, ?, ?)');
    actStmt.run(user.id, 'Account Created', `${user.full_name} registered a new account`, 'auth', 'completed');

    return res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      user,
      token,
      rememberMe: !!rememberMe
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ success: false, message: 'Server error during registration.', error: error.message });
  }
};

// User Login
exports.login = async (req, res) => {
  try {
    const { username, password, rememberMe } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username/email and password are required.'
      });
    }

    const cleanIdentifier = username.trim().toLowerCase();
    const userStmt = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?');
    const user = userStmt.get(cleanIdentifier, cleanIdentifier);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.'
      });
    }

    // Verify password
    const isMatch = bcrypt.compareSync(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.'
      });
    }

    // Update last login
    const updateLoginStmt = db.prepare('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?');
    updateLoginStmt.run(user.id);

    const token = generateToken(user.id, rememberMe);

    // Record session
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + (rememberMe ? 30 : 1));

    const sessionStmt = db.prepare('INSERT INTO sessions (user_id, token, remember_me, expires_at) VALUES (?, ?, ?, ?)');
    sessionStmt.run(user.id, token, rememberMe ? 1 : 0, expiryDate.toISOString());

    // Record activity
    const actStmt = db.prepare('INSERT INTO activities (user_id, title, description, type, status) VALUES (?, ?, ?, ?, ?)');
    actStmt.run(user.id, 'User Login', `${user.full_name} logged in (${rememberMe ? 'Remembered' : 'Standard Session'})`, 'auth', 'completed');

    const safeUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.full_name,
      avatar: user.avatar,
      role: user.role,
      created_at: user.created_at,
      last_login: new Date().toISOString()
    };

    return res.status(200).json({
      success: true,
      message: 'Login successful!',
      user: safeUser,
      token,
      rememberMe: !!rememberMe
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Server error during login.', error: error.message });
  }
};

// Get Current User Profile (Token Verification)
exports.getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve user profile.' });
  }
};

// User Logout
exports.logout = async (req, res) => {
  try {
    if (req.token) {
      const deleteSession = db.prepare('DELETE FROM sessions WHERE token = ?');
      deleteSession.run(req.token);
    }

    if (req.user) {
      const actStmt = db.prepare('INSERT INTO activities (user_id, title, description, type, status) VALUES (?, ?, ?, ?, ?)');
      actStmt.run(req.user.id, 'User Logout', `${req.user.full_name} logged out`, 'auth', 'completed');
    }

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Logout error.' });
  }
};

// Update Profile
exports.updateProfile = async (req, res) => {
  try {
    const { fullName, email, avatar } = req.body;
    const userId = req.user.id;

    const updateStmt = db.prepare(`
      UPDATE users 
      SET full_name = COALESCE(?, full_name),
          email = COALESCE(?, email),
          avatar = COALESCE(?, avatar)
      WHERE id = ?
    `);

    updateStmt.run(fullName || null, email || null, avatar || null, userId);

    const userStmt = db.prepare('SELECT id, username, email, full_name, role, avatar, created_at, last_login FROM users WHERE id = ?');
    const updatedUser = userStmt.get(userId);

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully!',
      user: updatedUser
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
};
