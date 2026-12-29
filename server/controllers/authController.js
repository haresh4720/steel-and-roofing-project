const bcrypt = require('bcryptjs');
const { getDb } = require('../db/connection');
const { signToken, setAuthCookie, clearAuthCookie } = require('../middleware/auth');

function register(req, res, next) {
  try {
    const db = getDb();
    const { name, email, phone, company_name = '', address = '', password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const result = db
      .prepare(
        `INSERT INTO users (name, email, phone, company_name, address, password_hash, role)
         VALUES (?, ?, ?, ?, ?, ?, 'customer')`
      )
      .run(name.trim(), normalizedEmail, phone.trim(), company_name.trim(), address.trim(), passwordHash);

    const user = db
      .prepare(
        `SELECT id, name, email, phone, company_name, address, role, created_at
         FROM users WHERE id = ?`
      )
      .get(result.lastInsertRowid);

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully! Welcome to Sri Velan Steels and Roofing.',
      user,
    });
  } catch (err) {
    return next(err);
  }
}

function login(req, res, next) {
  try {
    const db = getDb();
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const row = db
      .prepare(
        `SELECT id, name, email, phone, company_name, address, password_hash, role, created_at
         FROM users WHERE email = ?`
      )
      .get(normalizedEmail);

    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const { password_hash, ...user } = row;
    const token = signToken(user);
    setAuthCookie(res, token);

    return res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      user,
    });
  } catch (err) {
    return next(err);
  }
}

function adminLogin(req, res, next) {
  try {
    const db = getDb();
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const row = db
      .prepare(
        `SELECT id, name, email, phone, company_name, address, password_hash, role, created_at
         FROM users WHERE email = ? AND role = 'admin'`
      )
      .get(normalizedEmail);

    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      return res.status(401).json({ success: false, message: 'Invalid admin credentials.' });
    }

    const { password_hash, ...user } = row;
    const token = signToken(user);
    setAuthCookie(res, token);

    return res.json({
      success: true,
      message: 'Admin login successful.',
      user,
    });
  } catch (err) {
    return next(err);
  }
}

function logout(_req, res) {
  clearAuthCookie(res);
  return res.json({ success: true, message: 'Logged out successfully.' });
}

function session(req, res) {
  return res.json({
    success: true,
    user: req.user || null,
  });
}

function me(req, res) {
  const db = getDb();
  const wishlistCount = db.prepare('SELECT COUNT(*) as c FROM wishlist WHERE user_id = ?').get(req.user.id).c;
  const enquiryCount = db.prepare('SELECT COUNT(*) as c FROM enquiries WHERE user_id = ?').get(req.user.id).c;
  return res.json({
    success: true,
    user: req.user,
    stats: { wishlistCount, enquiryCount },
  });
}

function updateProfile(req, res, next) {
  try {
    const db = getDb();
    const { name, phone, company_name = '', address = '', current_password, new_password } = req.body;

    if (new_password) {
      if (!current_password) {
        return res.status(400).json({ success: false, message: 'Please enter your current password to set a new one.' });
      }
      const existing = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
      if (!bcrypt.compareSync(current_password, existing.password_hash)) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
      }
      const newHash = bcrypt.hashSync(new_password, 10);
      db.prepare(
        `UPDATE users
         SET name = ?, phone = ?, company_name = ?, address = ?, password_hash = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(name.trim(), phone.trim(), company_name.trim(), address.trim(), newHash, req.user.id);
    } else {
      db.prepare(
        `UPDATE users
         SET name = ?, phone = ?, company_name = ?, address = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(name.trim(), phone.trim(), company_name.trim(), address.trim(), req.user.id);
    }

    const updated = db
      .prepare(
        `SELECT id, name, email, phone, company_name, address, role, created_at, updated_at
         FROM users WHERE id = ?`
      )
      .get(req.user.id);

    return res.json({
      success: true,
      message: new_password ? 'Profile and password updated.' : 'Profile updated successfully.',
      user: updated,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, adminLogin, logout, session, me, updateProfile };
