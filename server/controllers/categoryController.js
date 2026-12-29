const { getDb } = require('../db/connection');
const { slugify, sanitizeUrl } = require('../utils/helpers');

function listCategories(_req, res, next) {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT c.id, c.name, c.slug, c.description, c.image_url, c.sort_order, c.created_at,
                COUNT(p.id) AS product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.name ASC`
      )
      .all();
    return res.json({ success: true, categories: rows });
  } catch (err) {
    return next(err);
  }
}

function createCategory(req, res, next) {
  try {
    const db = getDb();
    const { name, description = '', image_url = '', sort_order = 0 } = req.body;
    const slug = slugify(name);
    const info = db
      .prepare(
        `INSERT INTO categories (name, slug, description, image_url, sort_order)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(name.trim(), slug, description.trim(), sanitizeUrl(image_url), parseInt(sort_order, 10) || 0);

    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json({ success: true, message: 'Category created successfully.', category });
  } catch (err) {
    return next(err);
  }
}

function updateCategory(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    const name = req.body.name?.trim() || existing.name;
    const slug = slugify(name);
    const description = req.body.description !== undefined ? req.body.description.trim() : existing.description;
    const imageUrl = req.body.image_url !== undefined ? sanitizeUrl(req.body.image_url) : existing.image_url;
    const sortOrder = req.body.sort_order !== undefined ? parseInt(req.body.sort_order, 10) || 0 : existing.sort_order;

    db.prepare(
      `UPDATE categories
       SET name = ?, slug = ?, description = ?, image_url = ?, sort_order = ?
       WHERE id = ?`
    ).run(name, slug, description, imageUrl, sortOrder, id);

    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    return res.json({ success: true, message: 'Category updated successfully.', category });
  } catch (err) {
    return next(err);
  }
}

function deleteCategory(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    const productCount = db.prepare('SELECT COUNT(*) as c FROM products WHERE category_id = ?').get(id).c;
    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete "${existing.name}" because ${productCount} product(s) belong to it. Move or delete those products first.`,
      });
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    return res.json({ success: true, message: 'Category deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listCategories, createCategory, updateCategory, deleteCategory };
