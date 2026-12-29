const { getDb } = require('../db/connection');

const PUBLIC_KEYS = [
  'business_name',
  'brand_short',
  'tagline',
  'phone_primary',
  'phone_secondary',
  'whatsapp_number',
  'email',
  'address',
  'business_hours',
  'gst_number',
  'map_embed_url',
  'about_summary',
];

function getSettingsMap(db, keysOnly = null) {
  const rows = db.prepare('SELECT setting_key, setting_value FROM settings').all();
  const map = {};
  for (const r of rows) {
    if (!keysOnly || keysOnly.includes(r.setting_key)) {
      map[r.setting_key] = r.setting_value;
    }
  }
  return map;
}

function getPublicSettings(_req, res, next) {
  try {
    const db = getDb();
    return res.json({ success: true, settings: getSettingsMap(db, PUBLIC_KEYS) });
  } catch (err) {
    return next(err);
  }
}

function getAdminSettings(_req, res, next) {
  try {
    const db = getDb();
    return res.json({ success: true, settings: getSettingsMap(db) });
  } catch (err) {
    return next(err);
  }
}

function updateSettings(req, res, next) {
  try {
    const db = getDb();
    const upsert = db.prepare(`
      INSERT INTO settings (setting_key, setting_value, updated_at)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(setting_key) DO UPDATE SET
        setting_value = excluded.setting_value,
        updated_at = datetime('now')
    `);

    const tx = db.transaction(() => {
      for (const key of PUBLIC_KEYS) {
        if (req.body[key] !== undefined) {
          upsert.run(key, String(req.body[key]).trim());
        }
      }
    });
    tx();

    return res.json({
      success: true,
      message: 'Business settings saved successfully.',
      settings: getSettingsMap(db),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getPublicSettings, getAdminSettings, updateSettings };
