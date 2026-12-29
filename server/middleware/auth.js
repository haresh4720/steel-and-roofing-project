const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { getDb } = require('../db/connection');

const COOKIE_NAME = 'svs_token';

function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: config.isProd,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: config.isProd,
    sameSite: 'lax',
    path: '/',
  });
}

function getSafeUser(userId) {
  const db = getDb();
  return db
    .prepare(
      `SELECT id, name, email, phone, company_name, address, role, created_at, updated_at
       FROM users WHERE id = ?`
    )
    .get(userId);
}

function verifyToken(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = getSafeUser(payload.id);
    if (!user) {
      clearAuthCookie(res);
      return res.status(401).json({ success: false, message: 'Account not found. Please log in again.' });
    }
    req.user = user;
    return next();
  } catch (err) {
    clearAuthCookie(res);
    return res.status(401).json({ success: false, message: 'Invalid or expired session. Please log in again.' });
  }
}

function optionalAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    req.user = null;
    return next();
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = getSafeUser(payload.id) || null;
  } catch {
    req.user = null;
  }
  return next();
}

function requireAdmin(req, res, next) {
  verifyToken(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required.' });
    }
    return next();
  });
}

function requireCustomer(req, res, next) {
  verifyToken(req, res, () => {
    if (!['customer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Customer access required.' });
    }
    return next();
  });
}

module.exports = {
  COOKIE_NAME,
  signToken,
  setAuthCookie,
  clearAuthCookie,
  verifyToken,
  optionalAuth,
  requireAdmin,
  requireCustomer,
};
