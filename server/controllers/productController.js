const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const { getDb } = require('../db/connection');
const { slugify } = require('../utils/helpers');

function attachProductRelations(db, products, includeReviews = false) {
  if (!products.length) return products;
  const ids = products.map((p) => p.id);
  const placeholders = ids.map(() => '?').join(',');

  const images = db
    .prepare(
      `SELECT id, product_id, image_url, alt_text, is_primary, sort_order
       FROM product_images
       WHERE product_id IN (${placeholders})
       ORDER BY is_primary DESC, sort_order ASC, id ASC`
    )
    .all(...ids);

  const specs = db
    .prepare(
      `SELECT id, product_id, spec_key, spec_value, sort_order
       FROM product_specs
       WHERE product_id IN (${placeholders})
       ORDER BY sort_order ASC, id ASC`
    )
    .all(...ids);

  const imgMap = new Map();
  for (const img of images) {
    if (!imgMap.has(img.product_id)) imgMap.set(img.product_id, []);
    imgMap.get(img.product_id).push(img);
  }

  const specMap = new Map();
  for (const sp of specs) {
    if (!specMap.has(sp.product_id)) specMap.set(sp.product_id, []);
    specMap.get(sp.product_id).push(sp);
  }

  let reviewMap = null;
  if (includeReviews) {
    const reviews = db
      .prepare(
        `SELECT f.id, f.product_id, f.rating, f.comment, f.created_at, u.name AS customer_name, u.company_name
         FROM feedback f
         JOIN users u ON u.id = f.user_id
         WHERE f.product_id IN (${placeholders}) AND f.is_approved = 1
         ORDER BY f.created_at DESC`
      )
      .all(...ids);
    reviewMap = new Map();
    for (const r of reviews) {
      if (!reviewMap.has(r.product_id)) reviewMap.set(r.product_id, []);
      reviewMap.get(r.product_id).push(r);
    }
  }

  return products.map((p) => {
    const imgs = imgMap.get(p.id) || [];
    const primary = imgs.find((i) => i.is_primary) || imgs[0] || null;
    const out = {
      ...p,
      is_featured: Boolean(p.is_featured),
      primary_image: primary ? primary.image_url : '/images/cat-structural-steel.jpg',
      images: imgs,
      specs: specMap.get(p.id) || [],
    };
    if (includeReviews) {
      out.reviews = reviewMap.get(p.id) || [];
    }
    return out;
  });
}

function listProducts(req, res, next) {
  try {
    const db = getDb();
    const {
      category = '',
      search = '',
      featured = '',
      stock = '',
      sort = 'newest',
      page = '1',
      limit = '12',
    } = req.query;

    const where = [];
    const params = [];

    if (category) {
      if (/^\d+$/.test(category)) {
        where.push('p.category_id = ?');
        params.push(parseInt(category, 10));
      } else {
        where.push('c.slug = ?');
        params.push(category.trim().toLowerCase());
      }
    }

    if (search.trim()) {
      const q = `%${search.trim()}%`;
      where.push('(p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ? OR c.name LIKE ?)');
      params.push(q, q, q, q);
    }

    if (featured === '1' || featured === 'true') {
      where.push('p.is_featured = 1');
    }

    if (stock && ['In Stock', 'Low Stock', 'Made to Order', 'Out of Stock'].includes(stock)) {
      where.push('p.stock_status = ?');
      params.push(stock);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const sortMap = {
      price_asc: 'p.price ASC, p.name ASC',
      price_desc: 'p.price DESC, p.name ASC',
      name_asc: 'p.name ASC',
      name_desc: 'p.name DESC',
      featured: 'p.is_featured DESC, p.id DESC',
      newest: 'p.created_at DESC, p.id DESC',
    };
    const orderSql = sortMap[sort] || sortMap.newest;

    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 100);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);
    const offset = (safePage - 1) * safeLimit;

    const total = db
      .prepare(
        `SELECT COUNT(*) AS count
         FROM products p
         JOIN categories c ON c.id = p.category_id
         ${whereSql}`
      )
      .get(...params).count;

    const rows = db
      .prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p
         JOIN categories c ON c.id = p.category_id
         ${whereSql}
         ORDER BY ${orderSql}
         LIMIT ? OFFSET ?`
      )
      .all(...params, safeLimit, offset);

    const enriched = attachProductRelations(db, rows);

    return res.json({
      success: true,
      products: enriched,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      },
    });
  } catch (err) {
    return next(err);
  }
}

function getProductDetail(req, res, next) {
  try {
    const db = getDb();
    const idOrSlug = req.params.idOrSlug;
    const isNum = /^\d+$/.test(idOrSlug);

    const row = db
      .prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE ${isNum ? 'p.id = ?' : 'p.slug = ?'}`
      )
      .get(isNum ? parseInt(idOrSlug, 10) : idOrSlug);

    if (!row) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const [product] = attachProductRelations(db, [row], true);

    const relatedRows = db
      .prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE p.category_id = ? AND p.id != ?
         ORDER BY p.is_featured DESC, p.id DESC
         LIMIT 4`
      )
      .all(row.category_id, row.id);

    const related = attachProductRelations(db, relatedRows);

    const avgRating = product.reviews.length
      ? Number((product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length).toFixed(1))
      : 0;

    return res.json({
      success: true,
      product: { ...product, average_rating: avgRating, review_count: product.reviews.length },
      related,
    });
  } catch (err) {
    return next(err);
  }
}

function compareProducts(req, res, next) {
  try {
    const db = getDb();
    const rawIds = String(req.query.ids || '')
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isInteger(n) && n > 0);

    const uniqueIds = [...new Set(rawIds)].slice(0, 3);
    if (!uniqueIds.length) {
      return res.json({ success: true, products: [], specKeys: [] });
    }

    const placeholders = uniqueIds.map(() => '?').join(',');
    const rows = db
      .prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p
         JOIN categories c ON c.id = p.category_id
         WHERE p.id IN (${placeholders})`
      )
      .all(...uniqueIds);

    // Keep user's requested order
    const ordered = uniqueIds.map((id) => rows.find((r) => r.id === id)).filter(Boolean);
    const enriched = attachProductRelations(db, ordered);

    const specKeySet = new Set();
    for (const p of enriched) {
      for (const s of p.specs) {
        specKeySet.add(s.spec_key);
      }
    }

    return res.json({
      success: true,
      products: enriched,
      specKeys: Array.from(specKeySet),
    });
  } catch (err) {
    return next(err);
  }
}

function parseSpecsInput(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .filter((s) => s && String(s.spec_key || '').trim() && String(s.spec_value || '').trim())
      .map((s) => ({
        spec_key: String(s.spec_key).trim(),
        spec_value: String(s.spec_value).trim(),
      }));
  }
  try {
    const parsed = JSON.parse(raw);
    return parseSpecsInput(parsed);
  } catch {
    return [];
  }
}

function createProduct(req, res, next) {
  try {
    const db = getDb();
    const {
      category_id,
      name,
      sku,
      description = '',
      price,
      unit = 'per kg',
      stock_status = 'In Stock',
      is_featured = 0,
      specs,
    } = req.body;

    const cat = db.prepare('SELECT id FROM categories WHERE id = ?').get(parseInt(category_id, 10));
    if (!cat) {
      return res.status(400).json({ success: false, message: 'Selected category does not exist.' });
    }

    const baseSlug = slugify(name);
    let slug = baseSlug;
    let counter = 1;
    while (db.prepare('SELECT 1 FROM products WHERE slug = ?').get(slug)) {
      slug = `${baseSlug}-${counter++}`;
    }

    const cleanSpecs = parseSpecsInput(specs);

    const tx = db.transaction(() => {
      const info = db
        .prepare(
          `INSERT INTO products
            (category_id, name, slug, sku, description, price, unit, stock_status, is_featured)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          parseInt(category_id, 10),
          name.trim(),
          slug,
          sku.trim().toUpperCase(),
          description.trim(),
          Number(price),
          unit.trim(),
          stock_status,
          is_featured === true || is_featured === '1' || is_featured === 1 || is_featured === 'true' ? 1 : 0
        );

      const productId = info.lastInsertRowid;

      const insertSpec = db.prepare(
        `INSERT INTO product_specs (product_id, spec_key, spec_value, sort_order) VALUES (?, ?, ?, ?)`
      );
      cleanSpecs.forEach((s, idx) => insertSpec.run(productId, s.spec_key, s.spec_value, idx));

      if (req.files && req.files.length) {
        const insertImg = db.prepare(
          `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
           VALUES (?, ?, ?, ?, ?)`
        );
        req.files.forEach((file, idx) => {
          insertImg.run(productId, `/uploads/${file.filename}`, `${name.trim()} image ${idx + 1}`, idx === 0 ? 1 : 0, idx);
        });
      }

      return productId;
    });

    const newId = tx();
    const row = db
      .prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p JOIN categories c ON c.id = p.category_id
         WHERE p.id = ?`
      )
      .get(newId);
    const [product] = attachProductRelations(db, [row]);

    return res.status(201).json({ success: true, message: 'Product added successfully.', product });
  } catch (err) {
    return next(err);
  }
}

function updateProduct(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const categoryId = req.body.category_id !== undefined ? parseInt(req.body.category_id, 10) : existing.category_id;
    const name = req.body.name !== undefined ? req.body.name.trim() : existing.name;
    const sku = req.body.sku !== undefined ? req.body.sku.trim().toUpperCase() : existing.sku;
    const description = req.body.description !== undefined ? req.body.description.trim() : existing.description;
    const price = req.body.price !== undefined ? Number(req.body.price) : existing.price;
    const unit = req.body.unit !== undefined ? req.body.unit.trim() : existing.unit;
    const stockStatus = req.body.stock_status !== undefined ? req.body.stock_status : existing.stock_status;
    const isFeatured =
      req.body.is_featured !== undefined
        ? req.body.is_featured === true ||
          req.body.is_featured === '1' ||
          req.body.is_featured === 1 ||
          req.body.is_featured === 'true'
          ? 1
          : 0
        : existing.is_featured;

    let slug = existing.slug;
    if (name !== existing.name) {
      const baseSlug = slugify(name);
      slug = baseSlug;
      let counter = 1;
      while (db.prepare('SELECT 1 FROM products WHERE slug = ? AND id != ?').get(slug, id)) {
        slug = `${baseSlug}-${counter++}`;
      }
    }

    const tx = db.transaction(() => {
      db.prepare(
        `UPDATE products
         SET category_id = ?, name = ?, slug = ?, sku = ?, description = ?,
             price = ?, unit = ?, stock_status = ?, is_featured = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(categoryId, name, slug, sku, description, price, unit, stockStatus, isFeatured, id);

      if (req.body.specs !== undefined) {
        const cleanSpecs = parseSpecsInput(req.body.specs);
        db.prepare('DELETE FROM product_specs WHERE product_id = ?').run(id);
        const insertSpec = db.prepare(
          `INSERT INTO product_specs (product_id, spec_key, spec_value, sort_order) VALUES (?, ?, ?, ?)`
        );
        cleanSpecs.forEach((s, idx) => insertSpec.run(id, s.spec_key, s.spec_value, idx));
      }
    });

    tx();

    const row = db
      .prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p JOIN categories c ON c.id = p.category_id
         WHERE p.id = ?`
      )
      .get(id);
    const [product] = attachProductRelations(db, [row]);

    return res.json({ success: true, message: 'Product updated successfully.', product });
  } catch (err) {
    return next(err);
  }
}

function deleteProduct(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    const imgs = db.prepare('SELECT image_url FROM product_images WHERE product_id = ?').all(id);
    db.prepare('DELETE FROM products WHERE id = ?').run(id);

    for (const img of imgs) {
      if (img.image_url && img.image_url.startsWith('/uploads/')) {
        const filePath = path.join(config.uploadDir, path.basename(img.image_url));
        if (fs.existsSync(filePath)) {
          fs.unlink(filePath, () => {});
        }
      }
    }

    return res.json({ success: true, message: 'Product deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}

function uploadImages(req, res, next) {
  try {
    const db = getDb();
    const id = parseInt(req.params.id, 10);
    const product = db.prepare('SELECT id, name FROM products WHERE id = ?').get(id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    if (!req.files || !req.files.length) {
      return res.status(400).json({ success: false, message: 'Please select at least one image to upload.' });
    }

    const existingCount = db.prepare('SELECT COUNT(*) AS c FROM product_images WHERE product_id = ?').get(id).c;
    const insertImg = db.prepare(
      `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
       VALUES (?, ?, ?, ?, ?)`
    );

    const added = [];
    req.files.forEach((file, idx) => {
      const isPrimary = existingCount === 0 && idx === 0 ? 1 : 0;
      const url = `/uploads/${file.filename}`;
      const info = insertImg.run(id, url, `${product.name} image`, isPrimary, existingCount + idx);
      added.push({ id: info.lastInsertRowid, product_id: id, image_url: url, is_primary: isPrimary });
    });

    const allImages = db
      .prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC, id ASC')
      .all(id);

    return res.status(201).json({ success: true, message: `${added.length} image(s) uploaded.`, images: allImages });
  } catch (err) {
    return next(err);
  }
}

function deleteImage(req, res, next) {
  try {
    const db = getDb();
    const productId = parseInt(req.params.id, 10);
    const imageId = parseInt(req.params.imageId, 10);
    const img = db
      .prepare('SELECT * FROM product_images WHERE id = ? AND product_id = ?')
      .get(imageId, productId);
    if (!img) {
      return res.status(404).json({ success: false, message: 'Image not found.' });
    }

    db.prepare('DELETE FROM product_images WHERE id = ?').run(imageId);

    if (img.image_url && img.image_url.startsWith('/uploads/')) {
      const filePath = path.join(config.uploadDir, path.basename(img.image_url));
      if (fs.existsSync(filePath)) {
        fs.unlink(filePath, () => {});
      }
    }

    if (img.is_primary) {
      const nextImg = db
        .prepare('SELECT id FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1')
        .get(productId);
      if (nextImg) {
        db.prepare('UPDATE product_images SET is_primary = 1 WHERE id = ?').run(nextImg.id);
      }
    }

    return res.json({ success: true, message: 'Image deleted.' });
  } catch (err) {
    return next(err);
  }
}

function setPrimaryImage(req, res, next) {
  try {
    const db = getDb();
    const productId = parseInt(req.params.id, 10);
    const imageId = parseInt(req.params.imageId, 10);
    const img = db
      .prepare('SELECT id FROM product_images WHERE id = ? AND product_id = ?')
      .get(imageId, productId);
    if (!img) {
      return res.status(404).json({ success: false, message: 'Image not found.' });
    }
    const tx = db.transaction(() => {
      db.prepare('UPDATE product_images SET is_primary = 0 WHERE product_id = ?').run(productId);
      db.prepare('UPDATE product_images SET is_primary = 1 WHERE id = ?').run(imageId);
    });
    tx();
    return res.json({ success: true, message: 'Primary image updated.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listProducts,
  getProductDetail,
  compareProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadImages,
  deleteImage,
  setPrimaryImage,
};
