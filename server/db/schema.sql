-- ============================================================
-- Sri Velan Steels and Roofing — Database Schema (SQLite)
-- Designed with clean relational types portable to MySQL 8+
-- (INTEGER PRIMARY KEY AUTOINCREMENT -> INT AUTO_INCREMENT PRIMARY KEY)
-- ============================================================

PRAGMA foreign_keys = ON;

-- 1. USERS (Customers & Admin)
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  phone         TEXT    NOT NULL,
  company_name  TEXT    DEFAULT '',
  address       TEXT    DEFAULT '',
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- 2. CATEGORIES
CREATE TABLE IF NOT EXISTS categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL UNIQUE,
  slug        TEXT    NOT NULL UNIQUE,
  description TEXT    DEFAULT '',
  image_url   TEXT    DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_categories_sort ON categories(sort_order);

-- 3. PRODUCTS
CREATE TABLE IF NOT EXISTS products (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id  INTEGER NOT NULL,
  name         TEXT    NOT NULL,
  slug         TEXT    NOT NULL UNIQUE,
  sku          TEXT    NOT NULL UNIQUE,
  description  TEXT    DEFAULT '',
  price        REAL    NOT NULL CHECK (price >= 0),
  unit         TEXT    NOT NULL DEFAULT 'per kg',
  stock_status TEXT    NOT NULL DEFAULT 'In Stock'
                       CHECK (stock_status IN ('In Stock', 'Low Stock', 'Made to Order', 'Out of Stock')),
  is_featured  INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured);
CREATE INDEX IF NOT EXISTS idx_products_price    ON products(price);
CREATE INDEX IF NOT EXISTS idx_products_stock    ON products(stock_status);

-- 4. PRODUCT_IMAGES
CREATE TABLE IF NOT EXISTS product_images (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  image_url  TEXT    NOT NULL,
  alt_text   TEXT    DEFAULT '',
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);

-- 5. PRODUCT_SPECS
CREATE TABLE IF NOT EXISTS product_specs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  spec_key   TEXT    NOT NULL,
  spec_value TEXT    NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_product_specs_product ON product_specs(product_id);

-- 6. WISHLIST
CREATE TABLE IF NOT EXISTS wishlist (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, product_id),
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_wishlist_user    ON wishlist(user_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_product ON wishlist(product_id);

-- 7. ENQUIRIES (Quotation, Bulk Order, Custom Size)
CREATE TABLE IF NOT EXISTS enquiries (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_no        TEXT    NOT NULL UNIQUE,
  user_id             INTEGER NOT NULL,
  type                TEXT    NOT NULL CHECK (type IN ('quotation', 'bulk_order', 'custom_size')),
  status              TEXT    NOT NULL DEFAULT 'Pending'
                              CHECK (status IN ('Pending', 'In Review', 'Quoted', 'Approved', 'Rejected', 'Completed')),
  customer_name       TEXT    NOT NULL,
  customer_phone      TEXT    NOT NULL,
  customer_email      TEXT    NOT NULL,
  delivery_location   TEXT    DEFAULT '',
  required_date       TEXT    DEFAULT NULL,
  custom_product_type TEXT    DEFAULT '',
  custom_dimensions   TEXT    DEFAULT '',
  custom_quantity     REAL    DEFAULT NULL,
  custom_unit         TEXT    DEFAULT '',
  message             TEXT    DEFAULT '',
  quoted_total        REAL    DEFAULT NULL,
  created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_enquiries_user    ON enquiries(user_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_status  ON enquiries(status);
CREATE INDEX IF NOT EXISTS idx_enquiries_type    ON enquiries(type);
CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries(created_at);

-- 8. ENQUIRY_ITEMS
CREATE TABLE IF NOT EXISTS enquiry_items (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  enquiry_id            INTEGER NOT NULL,
  product_id            INTEGER,
  product_name_snapshot TEXT    NOT NULL,
  quantity              REAL    NOT NULL CHECK (quantity > 0),
  unit                  TEXT    NOT NULL DEFAULT 'units',
  unit_price_snapshot   REAL    DEFAULT NULL,
  FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)  ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_enquiry_items_enquiry ON enquiry_items(enquiry_id);
CREATE INDEX IF NOT EXISTS idx_enquiry_items_product ON enquiry_items(product_id);

-- 9. ENQUIRY_REPLIES
CREATE TABLE IF NOT EXISTS enquiry_replies (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  enquiry_id   INTEGER NOT NULL,
  admin_id     INTEGER,
  message      TEXT    NOT NULL,
  quoted_price REAL    DEFAULT NULL,
  status_after TEXT    DEFAULT NULL,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE,
  FOREIGN KEY (admin_id)   REFERENCES users(id)     ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_enquiry_replies_enquiry ON enquiry_replies(enquiry_id);

-- 10. FEEDBACK
CREATE TABLE IF NOT EXISTS feedback (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL,
  product_id    INTEGER,
  feedback_type TEXT    NOT NULL DEFAULT 'service' CHECK (feedback_type IN ('product', 'service')),
  rating        INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment       TEXT    NOT NULL,
  is_approved   INTEGER NOT NULL DEFAULT 0 CHECK (is_approved IN (0, 1)),
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_feedback_product  ON feedback(product_id);
CREATE INDEX IF NOT EXISTS idx_feedback_approved ON feedback(is_approved);
CREATE INDEX IF NOT EXISTS idx_feedback_user     ON feedback(user_id);

-- 11. SETTINGS
CREATE TABLE IF NOT EXISTS settings (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  setting_key   TEXT    NOT NULL UNIQUE,
  setting_value TEXT    DEFAULT '',
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);
