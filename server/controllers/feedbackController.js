const { getDb } = require('../db/connection');

function listApprovedFeedback(req, res, next) {
  try {
    const db = getDb();
    const productId = req.query.product_id ? parseInt(req.query.product_id, 10) : null;
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);

    let rows;
    if (productId) {
      rows = db
        .prepare(
          `SELECT f.id, f.product_id, f.feedback_type, f.rating, f.comment, f.created_at,
                  u.name AS customer_name, u.company_name,
                  p.name AS product_name
           FROM feedback f
           JOIN users u ON u.id = f.user_id
           LEFT JOIN products p ON p.id = f.product_id
           WHERE f.is_approved = 1 AND f.product_id = ?
           ORDER BY f.created_at DESC
           LIMIT ?`
        )
        .all(productId, limit);
    } else {
      rows = db
        .prepare(
          `SELECT f.id, f.product_id, f.feedback_type, f.rating, f.comment, f.created_at,
                  u.name AS customer_name, u.company_name,
                  p.name AS product_name
           FROM feedback f
           JOIN users u ON u.id = f.user_id
           LEFT JOIN products p ON p.id = f.product_id
           WHERE f.is_approved = 1
           ORDER BY f.created_at DESC
           LIMIT ?`
        )
        .all(limit);
    }

    return res.json({ success: true, feedback: rows });
  } catch (err) {
    return next(err);
  }
}

function submitFeedback(req, res, next) {
  try {
    const db = getDb();
    const { product_id = null, feedback_type = 'service', rating, comment } = req.body;
    const pid = product_id ? parseInt(product_id, 10) : null;

    if (pid) {
      const prod = db.prepare('SELECT id FROM products WHERE id = ?').get(pid);
      if (!prod) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }
    }

    const type = pid ? 'product' : feedback_type === 'product' ? 'product' : 'service';
    const info = db
      .prepare(
        `INSERT INTO feedback (user_id, product_id, feedback_type, rating, comment, is_approved)
         VALUES (?, ?, ?, ?, ?, 0)`
      )
      .run(req.user.id, pid, type, parseInt(rating, 10), comment.trim());

    return res.status(201).json({
      success: true,
      message: 'Thank you for your feedback! It will appear publicly after admin approval.',
      id: info.lastInsertRowid,
    });
  } catch (err) {
    return next(err);
  }
}

// --- Admin ---
function listAllFeedback(req, res, next) {
  try {
    const db = getDb();
    const { status = '' } = req.query;
    let whereSql = '';
    if (status === 'approved') whereSql = 'WHERE f.is_approved = 1';
    if (status === 'pending') whereSql = 'WHERE f.is_approved = 0';

    const rows = db
      .prepare(
        `SELECT f.*, u.name AS customer_name, u.email AS customer_email, u.company_name,
                p.name AS product_name
         FROM feedback f
         JOIN users u ON u.id = f.user_id
         LEFT JOIN products p ON p.id = f.product_id
         ${whereSql}
         ORDER BY f.is_approved ASC, f.created_at DESC`
      )
      .all();

    return res.json({ success: true, feedback: rows });
  } catch (err) {
    return next(err);
  }
}

function moderateFeedback(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT id FROM feedback WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Feedback record not found.' });
    }
    const isApproved = req.body.is_approved === true || req.body.is_approved === 1 || req.body.is_approved === '1' ? 1 : 0;
    db.prepare('UPDATE feedback SET is_approved = ? WHERE id = ?').run(isApproved, id);
    return res.json({
      success: true,
      message: isApproved ? 'Review approved and now visible on the website.' : 'Review hidden from public view.',
      is_approved: isApproved,
    });
  } catch (err) {
    return next(err);
  }
}

function deleteFeedback(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const info = db.prepare('DELETE FROM feedback WHERE id = ?').run(id);
    if (info.changes === 0) {
      return res.status(404).json({ success: false, message: 'Feedback record not found.' });
    }
    return res.json({ success: true, message: 'Review deleted.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listApprovedFeedback,
  submitFeedback,
  listAllFeedback,
  moderateFeedback,
  deleteFeedback,
};
