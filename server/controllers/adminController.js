const { getDb } = require('../db/connection');

function getDashboard(_req, res, next) {
  try {
    const db = getDb();

    const totalProducts = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
    const totalCategories = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
    const totalCustomers = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'customer'").get().c;
    const pendingEnquiries = db.prepare("SELECT COUNT(*) AS c FROM enquiries WHERE status = 'Pending'").get().c;
    const totalEnquiries = db.prepare('SELECT COUNT(*) AS c FROM enquiries').get().c;
    const pendingFeedback = db.prepare('SELECT COUNT(*) AS c FROM feedback WHERE is_approved = 0').get().c;

    // Build last 6 months series reliably (even if a month has 0 enquiries)
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
      months.push({ ym, label, count: 0 });
    }

    const monthlyRows = db
      .prepare(
        `SELECT strftime('%Y-%m', created_at) AS ym, COUNT(*) AS count
         FROM enquiries
         WHERE created_at >= datetime('now', '-6 months')
         GROUP BY ym
         ORDER BY ym ASC`
      )
      .all();

    const monthlyMap = new Map(monthlyRows.map((r) => [r.ym, r.count]));
    const enquiriesPerMonth = months.map((m) => ({
      month: m.ym,
      label: m.label,
      count: monthlyMap.get(m.ym) || 0,
    }));

    const statusRows = db
      .prepare(`SELECT status, COUNT(*) AS count FROM enquiries GROUP BY status`)
      .all();

    const typeRows = db
      .prepare(`SELECT type, COUNT(*) AS count FROM enquiries GROUP BY type`)
      .all();

    const recentEnquiries = db
      .prepare(
        `SELECT id, reference_no, type, status, customer_name, customer_phone, quoted_total, created_at
         FROM enquiries
         ORDER BY created_at DESC, id DESC
         LIMIT 8`
      )
      .all();

    return res.json({
      success: true,
      stats: {
        totalProducts,
        totalCategories,
        totalCustomers,
        pendingEnquiries,
        totalEnquiries,
        pendingFeedback,
      },
      charts: {
        enquiriesPerMonth,
        byStatus: statusRows,
        byType: typeRows,
      },
      recentEnquiries,
    });
  } catch (err) {
    return next(err);
  }
}

function listCustomers(req, res, next) {
  try {
    const db = getDb();
    const search = String(req.query.search || '').trim();
    let whereSql = "WHERE u.role = 'customer'";
    const params = [];
    if (search) {
      whereSql += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR u.company_name LIKE ?)';
      const q = `%${search}%`;
      params.push(q, q, q, q);
    }

    const rows = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.company_name, u.address, u.created_at,
                COUNT(DISTINCT e.id) AS enquiry_count,
                COUNT(DISTINCT w.id) AS wishlist_count
         FROM users u
         LEFT JOIN enquiries e ON e.user_id = u.id
         LEFT JOIN wishlist w ON w.user_id = u.id
         ${whereSql}
         GROUP BY u.id
         ORDER BY u.created_at DESC`
      )
      .all(...params);

    return res.json({ success: true, customers: rows });
  } catch (err) {
    return next(err);
  }
}

function getCustomerDetail(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const customer = db
      .prepare(
        `SELECT id, name, email, phone, company_name, address, created_at
         FROM users WHERE id = ? AND role = 'customer'`
      )
      .get(id);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    const enquiries = db
      .prepare(
        `SELECT id, reference_no, type, status, quoted_total, delivery_location, created_at
         FROM enquiries WHERE user_id = ?
         ORDER BY created_at DESC`
      )
      .all(id);
    return res.json({ success: true, customer, enquiries });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getDashboard, listCustomers, getCustomerDetail };
