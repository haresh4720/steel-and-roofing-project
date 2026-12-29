# Design and Development of a Web-Based Portal for Steel and Roofing Product Management

A full-stack, responsive web portal built for **Sri Velan Steels and Roofing** (Erode Road, Anandankovil, Karur, Tamil Nadu) to digitize product discovery, pricing enquiries, quotation workflows, and administrative management.

---

## Project Description

**Sri Velan Steels and Roofing** supplies roofing sheets, steel pipes, TMT bars, structural steel, bus body sections, and roofing accessories. This web portal brings the entire business online so customers can browse detailed specifications, compare products side by side, request quotations, submit bulk or custom-size enquiries, and track statuses live—while the owner manages inventory, customers, quotations, feedback, and business settings from one secured admin dashboard.

---

## Problem Statement

Traditionally, customers purchasing steel and roofing materials must visit the yard physically or call repeatedly to check availability, specifications, and daily rates. Quotations and customer enquiries are maintained manually in paper notebooks, leading to slow response times, misplaced records, difficulty tracking order progress, and limited visibility into monthly enquiry trends.

---

## Project Objectives

1. **Digitize Product Catalog:** Present all steel and roofing products with clear categories, galleries, technical specifications (`Size`, `Thickness`, `Grade`, `Length`, `Unit`), stock status, and indicative INR pricing.
2. **Simplify Quotations & Enquiries:** Provide structured online forms for standard quotations, bulk orders, and custom-size sheet/purlin cutting requests.
3. **Improve Transparency:** Give customers a live enquiry tracker (`Pending → In Review → Quoted → Approved → Completed / Rejected`) showing quoted INR totals and admin replies.
4. **Enable Smarter Selection:** Offer product search, filtering, sorting, wishlist saving, and side-by-side comparison of up to 3 products.
5. **Centralize Business Control:** Provide a role-secured admin dashboard with CRUD tools, multi-image upload, customer records, review moderation, settings management, and monthly enquiry analytics.

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript, Bootstrap 5.3, Bootstrap Icons, Chart.js 4, Google Fonts (`Poppins` & `Inter`) |
| **Backend** | Node.js, Express.js (REST API) |
| **Database** | SQLite via `better-sqlite3` (WAL mode, foreign keys ON, MySQL-portable relational schema) |
| **Authentication** | `bcryptjs` password hashing, JWT (`jsonwebtoken`) stored in `httpOnly`, `SameSite=Lax` cookies, role-based access (`customer` / `admin`) |
| **File Uploads** | `multer` (JPG/PNG/WEBP allowlist, 5 MB max per image, up to 6 images, saved to `/server/uploads`) |
| **Security & Validation** | `helmet` (configured CSP), `express-rate-limit`, `express-validator`, parameterized SQL queries, CORS allowlist, `.env` configuration |

---

## Features

### Customer Module
- **Authentication & Profile:** Register, Login, Logout, edit profile details, and change password.
- **Home Page:** Industrial hero banner, featured categories, featured products, why-choose-us section, interactive SVS brochure showcase, approved customer testimonials, and contact strip.
- **Product Listing:** Filter by category and availability, keyword search (name/SKU/description), sort by price or name, pagination, and loading skeletons.
- **Product Detail Page:** Image gallery with thumbnails, technical specification table, indicative INR pricing, stock badge, customer reviews + submission form, and related products.
- **Product Comparison:** Compare up to **3 products side by side** via the product cards or sticky comparison tray.
- **Wishlist:** Save/remove favorite products and launch a pre-filled quotation from wishlist items.
- **Request Quotation, Bulk Order & Customised Size Forms:** Dedicated online forms returning unique reference numbers (`SVS-2026-XXXX`).
- **My Enquiries Tracker:** Live 5-step progress tracker displaying status, items, quoted INR total, and admin replies.
- **Static & Support Pages:** About Us, Contact Us (with Google Map embed + service review form), FAQ accordion, and floating **WhatsApp "Chat with us"** & **Call Now** buttons.

### Admin Module (`/admin/login.html`)
- **Separate Admin Login:** Strict server-side `role = 'admin'` verification.
- **Analytics Dashboard:** KPI cards (total products, categories, customers, pending enquiries), **Chart.js** enquiries-per-month bar chart, status breakdown doughnut chart, and recent enquiries table.
- **Category Management:** Add, edit, and delete categories (prevents deleting categories that contain products).
- **Product Management:** Add, edit, delete products, dynamic specification rows, **multiple image upload via `multer`** (set primary / delete image), stock status, and featured toggle.
- **Customer Management:** Searchable customer directory with detailed modal showing enquiry history.
- **Enquiry Management:** Filter by type/status/search, reply with quoted INR price and message, and update statuses (visible online to the customer).
- **Feedback Moderation:** Approve, hide, or delete customer reviews.
- **Business Settings:** Edit business name, monogram, tagline, phone numbers, WhatsApp number, email, address, working hours, GST number, and Google Map embed URL.

---

## Installation Instructions

### Prerequisites
- **Node.js 18+** (tested on Node.js `v24.18.0`)
- **npm**

### Setup Steps
1. **Clone the repository**
   ```bash
   git clone <your-github-repo-url>
   cd <repo-folder-name>
   ```
2. **Install dependencies**
   ```bash
   npm install
   ```
3. **Configure environment variables**
   Copy `.env.example` to `.env` and set a strong random `JWT_SECRET` for production:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*
4. **Initialize & seed the database**
   Creates all 11 relational tables and populates realistic seed data (1 admin, 3 sample customers, 5 categories, 25 products, 150 specifications, enquiries, replies, reviews, and business settings):
   ```bash
   npm run seed
   ```
   *(To reset and re-seed fresh sample data anytime, run `npm run seed:reset`.)*

---

## How to Run the Project

Start the Express server:
```bash
npm start
```
*(For development auto-restart, run `npm run dev`.)*

Open in your browser:
- **Customer Portal:** [http://localhost:3000](http://localhost:3000)
- **Admin Dashboard:** [http://localhost:3000/admin/login.html](http://localhost:3000/admin/login.html)

### Seeded Local Demo Accounts
> Change these default credentials and `JWT_SECRET` before deploying to production. The seed script creates:
- **Admin:** `admin@srivelansteels.com` *(password configured in `server/db/seed.js`)*
- **Sample Customers:** `ramesh@example.com`, `senthil@example.com`, `priya@example.com` *(password configured in `server/db/seed.js`)*

---

## Folder Structure

```text
project/
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
├── server/
│   ├── server.js
│   ├── config/
│   │   └── env.js
│   ├── db/
│   │   ├── connection.js
│   │   ├── init.js
│   │   ├── schema.sql
│   │   └── seed.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   ├── upload.js
│   │   └── validate.js
│   ├── controllers/
│   ├── routes/
│   ├── utils/
│   │   └── helpers.js
│   └── uploads/
│       └── .gitkeep
└── public/
    ├── css/ (styles.css, admin.css)
    ├── js/ (api.js, layout.js, home.js, products.js, product-detail.js, compare.js, wishlist.js, auth.js, enquiries.js, static.js, admin/*.js)
    ├── images/ (hero, categories, flyers/)
    ├── *.html (customer storefront pages)
    └── admin/*.html (secured admin dashboard pages)
```

---

## REST API Overview

| Group | Method | Endpoint | Access | Description |
| --- | --- | --- | --- | --- |
| Health | GET | `/api/health` | Public | Server health check |
| Auth | POST | `/api/auth/register` | Public | Register customer account & issue JWT cookie |
| Auth | POST | `/api/auth/login` | Public | Customer login |
| Auth | POST | `/api/auth/admin/login` | Public | Admin-only login |
| Auth | POST | `/api/auth/logout` | Public | Clear JWT cookie |
| Auth | GET | `/api/auth/session` | Public | Check current session safely (`user` or `null`) |
| Auth | GET | `/api/auth/me` | Auth | Current user profile & counts |
| Auth | PUT | `/api/auth/profile` | Auth | Update profile or change password |
| Catalog | GET | `/api/categories` | Public | List categories with product counts |
| Catalog | GET | `/api/products` | Public | Filter, search, sort & paginate products |
| Catalog | GET | `/api/products/compare?ids=1,2,3` | Public | Compare up to 3 products side by side |
| Catalog | GET | `/api/products/:idOrSlug` | Public | Product details, gallery, specs, reviews & related |
| Wishlist | GET/POST/DELETE | `/api/wishlist/:productId?` | Customer | Manage saved wishlist items |
| Enquiries | POST/GET | `/api/enquiries` & `/api/enquiries/mine` | Customer | Submit & track quotations, bulk orders & custom sizes |
| Feedback | GET/POST | `/api/feedback/approved` & `/api/feedback` | Public/Customer | View approved reviews & submit new ratings |
| Settings | GET | `/api/settings/public` | Public | Storefront contact & branding settings |
| Admin | GET | `/api/admin/dashboard` | Admin | KPIs, monthly enquiry chart data & recent enquiries |
| Admin | CRUD | `/api/admin/categories/:id?` | Admin | Category management |
| Admin | CRUD | `/api/admin/products/:id?` | Admin | Product CRUD, specs, featured toggle & multi-image upload |
| Admin | GET | `/api/admin/customers/:id?` | Admin | Customer list & enquiry history |
| Admin | GET/POST/PATCH | `/api/admin/enquiries/:id?` | Admin | Filter enquiries, reply with INR quote & update status |
| Admin | GET/PATCH/DELETE | `/api/admin/feedback/:id?` | Admin | Approve, hide, or delete reviews |
| Admin | GET/PUT | `/api/admin/settings` | Admin | Read and update business settings |

---

## Database ER Diagram

```mermaid
erDiagram
    USERS ||--o{ WISHLIST : saves
    USERS ||--o{ ENQUIRIES : submits
    USERS ||--o{ ENQUIRY_REPLIES : sends
    USERS ||--o{ FEEDBACK : writes

    CATEGORIES ||--o{ PRODUCTS : contains

    PRODUCTS ||--o{ PRODUCT_IMAGES : has
    PRODUCTS ||--o{ PRODUCT_SPECS : defines
    PRODUCTS ||--o{ WISHLIST : saved_in
    PRODUCTS ||--o{ ENQUIRY_ITEMS : requested_in
    PRODUCTS ||--o{ FEEDBACK : reviewed_by

    ENQUIRIES ||--o{ ENQUIRY_ITEMS : includes
    ENQUIRIES ||--o{ ENQUIRY_REPLIES : receives

    USERS {
        int id PK
        string name
        string email UK
        string phone
        string company_name
        string address
        string password_hash
        string role
        datetime created_at
        datetime updated_at
    }
    CATEGORIES {
        int id PK
        string name UK
        string slug UK
        string description
        string image_url
        int sort_order
        datetime created_at
    }
    PRODUCTS {
        int id PK
        int category_id FK
        string name
        string slug UK
        string sku UK
        text description
        decimal price
        string unit
        string stock_status
        int is_featured
        datetime created_at
        datetime updated_at
    }
    PRODUCT_IMAGES {
        int id PK
        int product_id FK
        string image_url
        string alt_text
        int is_primary
        int sort_order
    }
    PRODUCT_SPECS {
        int id PK
        int product_id FK
        string spec_key
        string spec_value
        int sort_order
    }
    WISHLIST {
        int id PK
        int user_id FK
        int product_id FK
        datetime created_at
    }
    ENQUIRIES {
        int id PK
        string reference_no UK
        int user_id FK
        string type
        string status
        string customer_name
        string customer_phone
        string customer_email
        string delivery_location
        date required_date
        string custom_product_type
        string custom_dimensions
        decimal custom_quantity
        string custom_unit
        text message
        decimal quoted_total
        datetime created_at
        datetime updated_at
    }
    ENQUIRY_ITEMS {
        int id PK
        int enquiry_id FK
        int product_id FK
        string product_name_snapshot
        decimal quantity
        string unit
        decimal unit_price_snapshot
    }
    ENQUIRY_REPLIES {
        int id PK
        int enquiry_id FK
        int admin_id FK
        text message
        decimal quoted_price
        string status_after
        datetime created_at
    }
    FEEDBACK {
        int id PK
        int user_id FK
        int product_id FK
        string feedback_type
        int rating
        text comment
        int is_approved
        datetime created_at
    }
    SETTINGS {
        int id PK
        string setting_key UK
        text setting_value
        datetime updated_at
    }
```

### Core User Flows
1. **Customer Registration & Login:** Visitor registers → server hashes password & sets `httpOnly` JWT cookie → redirects to Profile.
2. **Search, Filter & Comparison:** Customer discovers products → compares up to 3 items side by side on specs & INR rates.
3. **Wishlist to Quotation:** Customer saves products → clicks *Quote All Wishlist Items* → submits enquiry → receives `SVS-2026-XXXX`.
4. **Bulk Order & Custom Size:** Fabricators submit delivery dates/locations or exact sheet lengths and bending specs.
5. **Admin Quote Reply & Status Tracking:** Admin replies with quoted INR price & updates status → customer sees live update on `My Enquiries`.
6. **Feedback Moderation:** Customer submits 1–5 star review → admin approves or hides it → approved reviews appear as testimonials.

---

## Team Members

| Name | Role & Contribution |
| --- | --- |
| **Haresh Kumar S R** | Frontend & UI Development — Home page, navigation, catalog, responsive design |
| **Navin Prasad SK** | Customer Enquiry Module — Quotation, bulk order, custom-size forms & tracking |
| **Nithiesh S** | Backend, Database & Admin Module — Node.js/Express API, SQLite schema, auth & admin dashboard |

---

## Future Enhancements

- **PDF Quotation & GST Invoice Generator:** One-click downloadable PDF quotes and tax invoices for approved orders.
- **Automated Notifications:** Email, SMS, and WhatsApp Business API alerts when admins reply or update enquiry status.
- **Online Payments & Order Tracking:** Razorpay/UPI advance payment integration and dispatch vehicle tracking.
- **Roofing Area & Steel Weight Calculator:** Built-in interactive estimator for sheet counts, purlin spacing, and TMT rod weights.
- **MySQL / Cloud Deployment:** Migrate from SQLite to MySQL 8+ (schema already designed for portability) with cloud image storage (S3/Cloudinary).
- **Multi-Language Support:** Tamil and English toggle for regional Karur customers and contractors.
