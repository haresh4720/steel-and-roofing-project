const { getDb } = require('../db/connection');
const { generateReferenceNo } = require('../utils/helpers');

const VALID_STATUSES = ['Pending', 'In Review', 'Quoted', 'Approved', 'Rejected', 'Completed'];

function hydrateEnquiries(db, enquiries) {
  if (!enquiries.length) return enquiries;
  const ids = enquiries.map((e) => e.id);
  const ph = ids.map(() => '?').join(',');

  const items = db
    .prepare(
      `SELECT ei.*, p.slug AS product_slug, p.sku AS product_sku
       FROM enquiry_items ei
       LEFT JOIN products p ON p.id = ei.product_id
       WHERE ei.enquiry_id IN (${ph})
       ORDER BY ei.id ASC`
    )
    .all(...ids);

  const replies = db
    .prepare(
      `SELECT r.*, u.name AS admin_name
       FROM enquiry_replies r
       LEFT JOIN users u ON u.id = r.admin_id
       WHERE r.enquiry_id IN (${ph})
       ORDER BY r.created_at ASC, r.id ASC`
    )
    .all(...ids);

  const itemMap = new Map();
  for (const it of items) {
    if (!itemMap.has(it.enquiry_id)) itemMap.set(it.enquiry_id, []);
    itemMap.get(it.enquiry_id).push(it);
  }

  const replyMap = new Map();
  for (const r of replies) {
    if (!replyMap.has(r.enquiry_id)) replyMap.set(r.enquiry_id, []);
    replyMap.get(r.enquiry_id).push(r);
  }

  return enquiries.map((e) => ({
    ...e,
    items: itemMap.get(e.id) || [],
    replies: replyMap.get(e.id) || [],
  }));
}

function createEnquiry(req, res, next) {
  try {
    const db = getDb();
    const {
      type,
      customer_name,
      customer_phone,
      customer_email,
      delivery_location = '',
      required_date = null,
      custom_product_type = '',
      custom_dimensions = '',
      custom_quantity = null,
      custom_unit = '',
      message = '',
      items = [],
    } = req.body;

    if ((type === 'quotation' || type === 'bulk_order') && (!Array.isArray(items) || items.length === 0)) {
      return res.status(400).json({ success: false, message: 'Please add at least one product to your enquiry.' });
    }

    if (type === 'custom_size' && (!custom_product_type.trim() || !custom_dimensions.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please specify the product type and custom dimensions.',
      });
    }

    const tx = db.transaction(() => {
      const refNo = generateReferenceNo(db);
      const info = db
        .prepare(
          `INSERT INTO enquiries (
            reference_no, user_id, type, status, customer_name, customer_phone, customer_email,
            delivery_location, required_date, custom_product_type, custom_dimensions,
            custom_quantity, custom_unit, message
          ) VALUES (?, ?, ?, 'Pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          refNo,
          req.user.id,
          type,
          (customer_name || req.user.name).trim(),
          (customer_phone || req.user.phone).trim(),
          (customer_email || req.user.email).trim().toLowerCase(),
          delivery_location.trim(),
          required_date || null,
          custom_product_type.trim(),
          custom_dimensions.trim(),
          custom_quantity ? Number(custom_quantity) : null,
          custom_unit.trim(),
          message.trim()
        );

      const enquiryId = info.lastInsertRowid;

      if (Array.isArray(items) && items.length > 0) {
        const insertItem = db.prepare(
          `INSERT INTO enquiry_items
            (enquiry_id, product_id, product_name_snapshot, quantity, unit, unit_price_snapshot)
           VALUES (?, ?, ?, ?, ?, ?)`
        );
        const getProd = db.prepare('SELECT id, name, unit, price FROM products WHERE id = ?');

        for (const it of items) {
          const qty = Number(it.quantity);
          if (!Number.isFinite(qty) || qty <= 0) continue;
          const prod = it.product_id ? getProd.get(parseInt(it.product_id, 10)) : null;
          const name = prod ? prod.name : String(it.product_name || 'Steel Product').trim();
          const unit = prod ? prod.unit : String(it.unit || 'units').trim();
          const price = prod ? prod.price : null;
          insertItem.run(enquiryId, prod ? prod.id : null, name, qty, unit, price);
        }
      }

      return enquiryId;
    });

    const newId = tx();
    const row = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(newId);
    const [enquiry] = hydrateEnquiries(db, [row]);

    return res.status(201).json({
      success: true,
      message: `Enquiry submitted successfully! Reference No: ${enquiry.reference_no}`,
      enquiry,
    });
  } catch (err) {
    return next(err);
  }
}

function listMyEnquiries(req, res, next) {
  try {
    const db = getDb();
    const { type = '', status = '' } = req.query;
    const where = ['user_id = ?'];
    const params = [req.user.id];

    if (type && ['quotation', 'bulk_order', 'custom_size'].includes(type)) {
      where.push('type = ?');
      params.push(type);
    }
    if (status && VALID_STATUSES.includes(status)) {
      where.push('status = ?');
      params.push(status);
    }

    const rows = db
      .prepare(`SELECT * FROM enquiries WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC`)
      .all(...params);

    return res.json({ success: true, enquiries: hydrateEnquiries(db, rows) });
  } catch (err) {
    return next(err);
  }
}

function getMyEnquiryById(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const row = db.prepare('SELECT * FROM enquiries WHERE id = ? AND user_id = ?').get(id, req.user.id);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Enquiry not found.' });
    }
    const [enquiry] = hydrateEnquiries(db, [row]);
    return res.json({ success: true, enquiry });
  } catch (err) {
    return next(err);
  }
}

// --- Admin Enquiry Endpoints ---
function listAllEnquiries(req, res, next) {
  try {
    const db = getDb();
    const { type = '', status = '', search = '' } = req.query;
    const where = [];
    const params = [];

    if (type && ['quotation', 'bulk_order', 'custom_size'].includes(type)) {
      where.push('e.type = ?');
      params.push(type);
    }
    if (status && VALID_STATUSES.includes(status)) {
      where.push('e.status = ?');
      params.push(status);
    }
    if (search.trim()) {
      const q = `%${search.trim()}%`;
      where.push('(e.reference_no LIKE ? OR e.customer_name LIKE ? OR e.customer_phone LIKE ? OR e.customer_email LIKE ?)');
      params.push(q, q, q, q);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = db
      .prepare(
        `SELECT e.*, u.company_name AS user_company
         FROM enquiries e
         LEFT JOIN users u ON u.id = e.user_id
         ${whereSql}
         ORDER BY e.created_at DESC, e.id DESC`
      )
      .all(...params);

    return res.json({ success: true, enquiries: hydrateEnquiries(db, rows) });
  } catch (err) {
    return next(err);
  }
}

function getEnquiryAdmin(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const row = db
      .prepare(
        `SELECT e.*, u.company_name AS user_company
         FROM enquiries e
         LEFT JOIN users u ON u.id = e.user_id
         WHERE e.id = ?`
      )
      .get(id);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Enquiry not found.' });
    }
    const [enquiry] = hydrateEnquiries(db, [row]);
    return res.json({ success: true, enquiry });
  } catch (err) {
    return next(err);
  }
}

function replyEnquiry(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const enquiry = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id);
    if (!enquiry) {
      return res.status(404).json({ success: false, message: 'Enquiry not found.' });
    }

    const { message, quoted_price = null, status } = req.body;
    const priceVal =
      quoted_price !== null && quoted_price !== undefined && quoted_price !== '' ? Number(quoted_price) : null;
    const nextStatus = status && VALID_STATUSES.includes(status) ? status : priceVal !== null ? 'Quoted' : enquiry.status;

    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO enquiry_replies (enquiry_id, admin_id, message, quoted_price, status_after)
         VALUES (?, ?, ?, ?, ?)`
      ).run(id, req.user.id, message.trim(), priceVal, nextStatus);

      db.prepare(
        `UPDATE enquiries
         SET status = ?,
             quoted_total = COALESCE(?, quoted_total),
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(nextStatus, priceVal, id);
    });

    tx();
    const updatedRow = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id);
    const [updated] = hydrateEnquiries(db, [updatedRow]);
    return res.json({
      success: true,
      message: `Reply sent and status updated to ${nextStatus}.`,
      enquiry: updated,
    });
  } catch (err) {
    return next(err);
  }
}

function updateEnquiryStatus(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid enquiry status.' });
    }
    const existing = db.prepare('SELECT id FROM enquiries WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Enquiry not found.' });
    }

    db.prepare(`UPDATE enquiries SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(status, id);
    return res.json({ success: true, message: `Status updated to ${status}.`, status });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  VALID_STATUSES,
  createEnquiry,
  listMyEnquiries,
  getMyEnquiryById,
  listAllEnquiries,
  getEnquiryAdmin,
  replyEnquiry,
  updateEnquiryStatus,
};
