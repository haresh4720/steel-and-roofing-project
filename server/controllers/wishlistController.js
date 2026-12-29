const { getDb } = require('../db/connection');

function getWishlist(req, res, next) {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT w.id AS wishlist_id, w.created_at AS saved_at,
                p.id, p.name, p.slug, p.sku, p.price, p.unit, p.stock_status, p.is_featured,
                c.name AS category_name, c.slug AS category_slug,
                (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS primary_image
         FROM wishlist w
         JOIN products p ON p.id = w.product_id
         JOIN categories c ON c.id = p.category_id
         WHERE w.user_id = ?
         ORDER BY w.created_at DESC`
      )
      .all(req.user.id);

    const items = rows.map((r) => ({
      ...r,
      primary_image: r.primary_image || '/images/cat-structural-steel.jpg',
    }));

    return res.json({ success: true, items, productIds: items.map((i) => i.id) });
  } catch (err) {
    return next(err);
  }
}

function addToWishlist(req, res, next) {
  try {
    const db = getDb();
    const productId = parseInt(req.body.product_id, 10);
    const product = db.prepare('SELECT id, name FROM products WHERE id = ?').get(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    db.prepare('INSERT OR IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)').run(req.user.id, productId);
    const count = db.prepare('SELECT COUNT(*) AS c FROM wishlist WHERE user_id = ?').get(req.user.id).c;
    return res.status(201).json({
      success: true,
      message: `"${product.name}" added to your wishlist.`,
      count,
    });
  } catch (err) {
    return next(err);
  }
}

function removeFromWishlist(req, res, next) {
  try {
    const db = getDb();
    const productId = parseInt(req.params.productId, 10);
    db.prepare('DELETE FROM wishlist WHERE user_id = ? AND product_id = ?').run(req.user.id, productId);
    const count = db.prepare('SELECT COUNT(*) AS c FROM wishlist WHERE user_id = ?').get(req.user.id).c;
    return res.json({
      success: true,
      message: 'Removed from wishlist.',
      count,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
