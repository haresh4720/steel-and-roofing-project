const bcrypt = require('bcryptjs');
const { initDatabase } = require('./init');
const { closeDb } = require('./connection');

const RESET = process.argv.includes('--reset');

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function seedDatabase() {
  const db = initDatabase();

  if (RESET) {
    console.log('Resetting existing data...');
    db.pragma('foreign_keys = OFF');
    const tables = [
      'enquiry_replies',
      'enquiry_items',
      'enquiries',
      'wishlist',
      'feedback',
      'product_specs',
      'product_images',
      'products',
      'categories',
      'users',
      'settings',
    ];
    for (const table of tables) {
      db.prepare(`DELETE FROM ${table}`).run();
      db.prepare(`DELETE FROM sqlite_sequence WHERE name = ?`).run(table);
    }
    db.pragma('foreign_keys = ON');
  }

  const runSeed = db.transaction(() => {
    // ---------------- SETTINGS ----------------
    const settingsData = [
      ['business_name', 'Sri Velan Steels and Roofing'],
      ['brand_short', 'SVS'],
      ['tagline', 'Build Stronger... Work Smarter...'],
      ['phone_primary', '99441 29639'],
      ['phone_secondary', '96554 43375'],
      ['whatsapp_number', '919944129639'],
      ['email', 'sales@srivelansteels.com'],
      ['address', 'Opposite to Amman Arul Mahal, Erode Road, Anandankovil, Karur, Tamil Nadu - 639008'],
      ['business_hours', 'Mon - Sat: 8:30 AM - 7:30 PM | Sun: 9:00 AM - 1:00 PM'],
      ['gst_number', '33AABCS1429B1Z5'],
      [
        'map_embed_url',
        'https://maps.google.com/maps?q=Erode+Road+Anandankovil+Karur+Tamil+Nadu&t=&z=14&ie=UTF8&iwloc=&output=embed',
      ],
      [
        'about_summary',
        'Trusted supplier of roofing sheets, MS pipes, TMT bars, structural steel, bus body materials, and shed fabrication accessories across Karur, Erode, Namakkal, and Tiruppur.',
      ],
    ];

    const upsertSetting = db.prepare(`
      INSERT INTO settings (setting_key, setting_value, updated_at)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(setting_key) DO NOTHING
    `);
    for (const [k, v] of settingsData) {
      upsertSetting.run(k, v);
    }

    // ---------------- USERS ----------------
    const insertUser = db.prepare(`
      INSERT OR IGNORE INTO users (name, email, phone, company_name, address, password_hash, role)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const adminHash = bcrypt.hashSync('Admin@123', 10);
    const customerHash = bcrypt.hashSync('Customer@123', 10);

    insertUser.run(
      'Velan Admin',
      'admin@srivelansteels.com',
      '9944129639',
      'Sri Velan Steels and Roofing',
      'Opposite to Amman Arul Mahal, Erode Road, Anandankovil, Karur',
      adminHash,
      'admin'
    );

    insertUser.run(
      'Ramesh Kumar',
      'ramesh@example.com',
      '9842156789',
      'RK Fabricators',
      '42 Kovai Road, Karur, Tamil Nadu',
      customerHash,
      'customer'
    );

    insertUser.run(
      'Senthil Nathan',
      'senthil@example.com',
      '9789034521',
      'Nathan Bus Body Works',
      '18 Salem Bypass Road, Karur, Tamil Nadu',
      customerHash,
      'customer'
    );

    insertUser.run(
      'Priya Constructions',
      'priya@example.com',
      '9443218976',
      'Priya Builders & Sheds',
      '105 Perundurai Road, Erode, Tamil Nadu',
      customerHash,
      'customer'
    );

    const adminUser = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@srivelansteels.com');
    const custRamesh = db.prepare('SELECT id FROM users WHERE email = ?').get('ramesh@example.com');
    const custSenthil = db.prepare('SELECT id FROM users WHERE email = ?').get('senthil@example.com');
    const custPriya = db.prepare('SELECT id FROM users WHERE email = ?').get('priya@example.com');

    // ---------------- CATEGORIES ----------------
    const categories = [
      {
        name: 'Roofing Sheets',
        description:
          'PPGI colour-coated, Galvalume bare, tile profile, UPVC insulated, and polycarbonate daylight roofing sheets for industrial, farm, and residential sheds.',
        image_url: '/images/cat-roofing-sheets.jpg',
        sort_order: 1,
      },
      {
        name: 'Steel Pipes',
        description:
          'Precision MS square, rectangular, round, GI pipes, and bus body grade hollow sections for fabrication, trusses, and coach building.',
        image_url: '/images/cat-steel-pipes.jpg',
        sort_order: 2,
      },
      {
        name: 'TMT Bars',
        description:
          'High-strength Fe 550D corrosion-resistant TMT reinforcement bars for residential foundations, commercial buildings, and industrial flooring.',
        image_url: '/images/cat-tmt-bars.jpg',
        sort_order: 3,
      },
      {
        name: 'Structural Steel',
        description:
          'Heavy-duty MS angles, ISMC channels, ISMB I-beams, C & Z purlins, and MS patta/flat bars for warehouse sheds and fabrication projects.',
        image_url: '/images/cat-structural-steel.jpg',
        sort_order: 4,
      },
      {
        name: 'Roofing Accessories',
        description:
          'Self-drilling screws, ridge caps, flashings, J/L bolts, turbo ventilators, and rainwater gutters to complete any roofing installation.',
        image_url: '/images/cat-accessories.jpg',
        sort_order: 5,
      },
    ];

    const insertCat = db.prepare(`
      INSERT OR IGNORE INTO categories (name, slug, description, image_url, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `);

    const catMap = {};
    for (const c of categories) {
      const slug = slugify(c.name);
      insertCat.run(c.name, slug, c.description, c.image_url, c.sort_order);
      catMap[c.name] = db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug).id;
    }

    // ---------------- PRODUCTS (25 items: 5 per category) ----------------
    const products = [
      // --- Roofing Sheets ---
      {
        category: 'Roofing Sheets',
        name: 'PPGI Colour Coated Trapezoidal Sheet',
        sku: 'SVS-RS-101',
        description:
          'Premium pre-painted galvanized iron trapezoidal roofing sheet with UV-resistant polyester coating. Ideal for factory sheds, warehouses, and commercial canopies.',
        price: 78,
        unit: 'per sq.ft',
        stock_status: 'In Stock',
        is_featured: 1,
        images: ['/images/cat-roofing-sheets.jpg', '/images/flyers/svs-roofing-sheets.jpg'],
        specs: [
          ['Size / Effective Width', '1000 mm (3.28 ft)'],
          ['Thickness', '0.45 mm / 0.50 mm'],
          ['Grade', 'AZ150 / 550 MPa'],
          ['Length', '8 ft to 24 ft (Custom Cut)'],
          ['Unit', 'per sq.ft'],
          ['Colours Available', 'Royal Blue, Brick Red, Off White, Green'],
        ],
      },
      {
        category: 'Roofing Sheets',
        name: 'Bare Galvalume Roofing Sheet',
        sku: 'SVS-RS-102',
        description:
          'Aluminium-zinc alloy coated bare Galvalume sheet offering superior heat reflectivity and long-term rust protection for coastal and industrial roofs.',
        price: 68,
        unit: 'per sq.ft',
        stock_status: 'In Stock',
        is_featured: 1,
        images: ['/images/cat-roofing-sheets.jpg', '/images/hero-warehouse.jpg'],
        specs: [
          ['Size / Effective Width', '1000 mm'],
          ['Thickness', '0.47 mm'],
          ['Grade', 'AZ150 Zincalume'],
          ['Length', '6 ft to 20 ft'],
          ['Unit', 'per sq.ft'],
          ['Finish', 'Mill Finish Bare Alloy'],
        ],
      },
      {
        category: 'Roofing Sheets',
        name: 'Tile Profile Colour Roofing Sheet',
        sku: 'SVS-RS-103',
        description:
          'Aesthetic clay-tile look steel roofing sheet built for villas, farmhouses, car parking sheds, and residential terraces.',
        price: 88,
        unit: 'per sq.ft',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-roofing-sheets.jpg', '/images/flyers/svs-roofing-sheets.jpg'],
        specs: [
          ['Size / Effective Width', '1020 mm'],
          ['Thickness', '0.50 mm'],
          ['Grade', 'PPGL 550 MPa'],
          ['Length', '8 ft to 18 ft'],
          ['Unit', 'per sq.ft'],
          ['Colours Available', 'Terracotta Red, Coffee Brown, Slate Grey'],
        ],
      },
      {
        category: 'Roofing Sheets',
        name: 'Polycarbonate Daylight Roofing Sheet',
        sku: 'SVS-RS-104',
        description:
          'UV-stabilized corrugated polycarbonate skylight sheet designed to bring natural daylight inside industrial sheds and reduce daytime power bills.',
        price: 96,
        unit: 'per sq.ft',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-roofing-sheets.jpg', '/images/flyers/svs-shed-work.jpg'],
        specs: [
          ['Size / Width', '1050 mm'],
          ['Thickness', '2.0 mm'],
          ['Grade', 'UV-Coated Virgin Polycarbonate'],
          ['Length', '10 ft / 12 ft'],
          ['Unit', 'per sq.ft'],
          ['Light Transmission', '82% Clear / 45% Opal'],
        ],
      },
      {
        category: 'Roofing Sheets',
        name: 'UPVC Heat-Insulated Roofing Sheet',
        sku: 'SVS-RS-105',
        description:
          'Triple-layer UPVC roofing sheet with superior thermal and acoustic insulation. Popular for dairy farms, poultry sheds, and chemical plants.',
        price: 112,
        unit: 'per sq.ft',
        stock_status: 'Made to Order',
        is_featured: 0,
        images: ['/images/cat-roofing-sheets.jpg', '/images/flyers/svs-overview.jpg'],
        specs: [
          ['Size / Width', '1050 mm'],
          ['Thickness', '2.5 mm'],
          ['Grade', '3-Layer ASA-UPVC'],
          ['Length', '10 ft to 20 ft'],
          ['Unit', 'per sq.ft'],
          ['Heat Reduction', 'Up to 6°C cooler'],
        ],
      },

      // --- Steel Pipes ---
      {
        category: 'Steel Pipes',
        name: 'MS Square Pipe (SHS)',
        sku: 'SVS-SP-201',
        description:
          'Electric resistance welded mild steel square hollow section pipe widely used in shed columns, gates, bus body framing, and structural trusses.',
        price: 74,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 1,
        images: ['/images/cat-steel-pipes.jpg', '/images/flyers/svs-fabrication.jpg'],
        specs: [
          ['Size', '25x25 mm to 150x150 mm'],
          ['Thickness', '1.6 mm to 4.8 mm'],
          ['Grade', 'IS 4923 YSt 210 / 240'],
          ['Length', '6 meters (20 ft)'],
          ['Unit', 'per kg'],
          ['Finish', 'Black / Primed MS'],
        ],
      },
      {
        category: 'Steel Pipes',
        name: 'MS Rectangular Pipe (RHS)',
        sku: 'SVS-SP-202',
        description:
          'High-strength mild steel rectangular hollow section ideal for industrial purlins, mezzanine beams, bus body chassis frames, and heavy gates.',
        price: 76,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 1,
        images: ['/images/cat-steel-pipes.jpg', '/images/flyers/svs-bus-body.jpg'],
        specs: [
          ['Size', '40x20 mm to 122x61 mm'],
          ['Thickness', '1.6 mm to 4.5 mm'],
          ['Grade', 'IS 4923 YSt 240'],
          ['Length', '6 meters (20 ft)'],
          ['Unit', 'per kg'],
          ['Finish', 'Mill Black MS'],
        ],
      },
      {
        category: 'Steel Pipes',
        name: 'MS Round Pipe (ERW)',
        sku: 'SVS-SP-203',
        description:
          'Versatile mild steel round pipe suitable for structural bracing, railings, agricultural shed trusses, and general fabrication works.',
        price: 72,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-steel-pipes.jpg'],
        specs: [
          ['Size', '1/2 inch to 6 inch NB'],
          ['Thickness', '2.0 mm to 4.0 mm'],
          ['Grade', 'IS 1239 / IS 1161'],
          ['Length', '6 meters (20 ft)'],
          ['Unit', 'per kg'],
          ['Finish', 'Black Mild Steel'],
        ],
      },
      {
        category: 'Steel Pipes',
        name: 'GI Galvanized Round Pipe',
        sku: 'SVS-SP-204',
        description:
          'Hot-dip galvanized iron pipe with zinc coating for enhanced corrosion resistance in outdoor fencing, water lines, and coastal shed structures.',
        price: 94,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-steel-pipes.jpg', '/images/flyers/svs-shed-work.jpg'],
        specs: [
          ['Size', '3/4 inch to 4 inch NB'],
          ['Thickness', '2.6 mm / 3.2 mm (Medium)'],
          ['Grade', 'IS 1239 Part 1'],
          ['Length', '6 meters (20 ft)'],
          ['Unit', 'per kg'],
          ['Coating', 'Hot-Dip Galvanized Zinc'],
        ],
      },
      {
        category: 'Steel Pipes',
        name: 'Bus Body Grade Hollow Section',
        sku: 'SVS-SP-205',
        description:
          'Lightweight, crisp-bend cold-rolled & GP square/rectangular tubes specially stocked for Karur bus body builders and coach fabricators.',
        price: 86,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 1,
        images: ['/images/cat-steel-pipes.jpg', '/images/flyers/svs-fabrication.jpg'],
        specs: [
          ['Size', '25x25 mm, 40x40 mm, 50x25 mm'],
          ['Thickness', '1.2 mm / 1.6 mm / 2.0 mm'],
          ['Grade', 'CRCA / Pre-Galvanized GP'],
          ['Length', '6 meters (20 ft)'],
          ['Unit', 'per kg'],
          ['Application', 'Bus Body & Coach Framing'],
        ],
      },

      // --- TMT Bars ---
      {
        category: 'TMT Bars',
        name: 'Fe 550D TMT Bar — 8mm',
        sku: 'SVS-TM-301',
        description:
          'High-ductility 8mm Fe 550D thermo-mechanically treated steel bar recommended for stirrups, rings, and slab distribution steel.',
        price: 66,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-tmt-bars.jpg'],
        specs: [
          ['Size / Diameter', '8 mm'],
          ['Weight per Rod', '4.74 kg (approx.)'],
          ['Grade', 'Fe 550D (IS 1786)'],
          ['Length', '12 meters (40 ft)'],
          ['Unit', 'per kg'],
          ['Standard', 'ISI Certified'],
        ],
      },
      {
        category: 'TMT Bars',
        name: 'Fe 550D TMT Bar — 10mm',
        sku: 'SVS-TM-302',
        description:
          '10mm Fe 550D TMT bar providing strong concrete bonding and earthquake resistance for residential slabs and beams.',
        price: 64,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-tmt-bars.jpg'],
        specs: [
          ['Size / Diameter', '10 mm'],
          ['Weight per Rod', '7.40 kg (approx.)'],
          ['Grade', 'Fe 550D (IS 1786)'],
          ['Length', '12 meters (40 ft)'],
          ['Unit', 'per kg'],
          ['Rib Pattern', 'Double-Rib Earthquake Resistant'],
        ],
      },
      {
        category: 'TMT Bars',
        name: 'Fe 550D TMT Bar — 12mm',
        sku: 'SVS-TM-303',
        description:
          'Our fastest-moving 12mm TMT reinforcement bar for house columns, roof beams, shed pedestal footings, and industrial slabs.',
        price: 62,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 1,
        images: ['/images/cat-tmt-bars.jpg'],
        specs: [
          ['Size / Diameter', '12 mm'],
          ['Weight per Rod', '10.65 kg (approx.)'],
          ['Grade', 'Fe 550D (IS 1786)'],
          ['Length', '12 meters (40 ft)'],
          ['Unit', 'per kg'],
          ['Bendability', 'Superior Weld & Bend Ductility'],
        ],
      },
      {
        category: 'TMT Bars',
        name: 'Fe 550D TMT Bar — 16mm',
        sku: 'SVS-TM-304',
        description:
          'Heavy-duty 16mm Fe 550D TMT bar engineered for multi-storey columns, crane plinth beams, and commercial foundations.',
        price: 61,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-tmt-bars.jpg'],
        specs: [
          ['Size / Diameter', '16 mm'],
          ['Weight per Rod', '18.96 kg (approx.)'],
          ['Grade', 'Fe 550D (IS 1786)'],
          ['Length', '12 meters (40 ft)'],
          ['Unit', 'per kg'],
          ['Standard', 'ISI Certified'],
        ],
      },
      {
        category: 'TMT Bars',
        name: 'Fe 550D TMT Bar — 20mm',
        sku: 'SVS-TM-305',
        description:
          'Structural-grade 20mm TMT bar designed for high-load industrial foundations, godown columns, and heavy civil structures.',
        price: 61,
        unit: 'per kg',
        stock_status: 'Low Stock',
        is_featured: 0,
        images: ['/images/cat-tmt-bars.jpg'],
        specs: [
          ['Size / Diameter', '20 mm'],
          ['Weight per Rod', '29.60 kg (approx.)'],
          ['Grade', 'Fe 550D (IS 1786)'],
          ['Length', '12 meters (40 ft)'],
          ['Unit', 'per kg'],
          ['Standard', 'ISI Certified'],
        ],
      },

      // --- Structural Steel ---
      {
        category: 'Structural Steel',
        name: 'MS Equal Angle (L-Angle)',
        sku: 'SVS-SS-401',
        description:
          'Hot-rolled mild steel L-angle section essential for roof trusses, tower fabrication, bus body brackets, and frame supports.',
        price: 66,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 1,
        images: ['/images/cat-structural-steel.jpg', '/images/flyers/svs-fabrication.jpg'],
        specs: [
          ['Size', '25x25 mm to 100x100 mm'],
          ['Thickness', '3 mm / 5 mm / 6 mm / 8 mm'],
          ['Grade', 'IS 2062 E250'],
          ['Length', '6 meters (20 ft)'],
          ['Unit', 'per kg'],
          ['Finish', 'Hot-Rolled Black'],
        ],
      },
      {
        category: 'Structural Steel',
        name: 'MS Channel (ISMC)',
        sku: 'SVS-SS-402',
        description:
          'Indian Standard Medium Channel engineered for heavy industrial sheds, warehouse girders, mezzanine floors, and vehicle frames.',
        price: 68,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-structural-steel.jpg', '/images/flyers/svs-bus-body.jpg'],
        specs: [
          ['Size', 'ISMC 75 / 100 / 125 / 150 / 200'],
          ['Thickness (Web)', '4.4 mm to 6.1 mm'],
          ['Grade', 'IS 2062 E250'],
          ['Length', '6 m / 12 m'],
          ['Unit', 'per kg'],
          ['Standard', 'IS 808'],
        ],
      },
      {
        category: 'Structural Steel',
        name: 'MS I-Beam (ISMB)',
        sku: 'SVS-SS-403',
        description:
          'High load-bearing mild steel I-beam / joist used in long-span factory columns, PEB rafters, overhead cranes, and commercial decks.',
        price: 71,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 1,
        images: ['/images/cat-structural-steel.jpg', '/images/flyers/svs-bus-body.jpg'],
        specs: [
          ['Size', 'ISMB 100 / 150 / 200 / 250 / 300'],
          ['Thickness (Flange)', '7.0 mm to 12.4 mm'],
          ['Grade', 'IS 2062 E250 / E350'],
          ['Length', '6 m / 12 m'],
          ['Unit', 'per kg'],
          ['Standard', 'IS 808'],
        ],
      },
      {
        category: 'Structural Steel',
        name: 'C & Z Purlin Section',
        sku: 'SVS-SS-404',
        description:
          'Cold-formed galvanized and primed C & Z purlins offering high strength-to-weight ratio for fast installation of industrial roofing sheets.',
        price: 82,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-structural-steel.jpg', '/images/flyers/svs-shed-work.jpg'],
        specs: [
          ['Size', '100x50 to 250x75 mm'],
          ['Thickness', '1.6 mm / 2.0 mm / 2.5 mm'],
          ['Grade', 'GI Z275 / 345 MPa'],
          ['Length', 'Custom cut up to 12 m'],
          ['Unit', 'per kg'],
          ['Finish', 'Galvanized / Red Oxide'],
        ],
      },
      {
        category: 'Structural Steel',
        name: 'MS Patta / Flat Bar',
        sku: 'SVS-SS-405',
        description:
          'Mild steel flat bar (patta) stocked in wide sizes for grills, brackets, earthing strips, base plates, and general welding fabrication.',
        price: 65,
        unit: 'per kg',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-structural-steel.jpg'],
        specs: [
          ['Size (Width)', '20 mm to 150 mm'],
          ['Thickness', '3 mm to 12 mm'],
          ['Grade', 'IS 2062 E250'],
          ['Length', '6 meters (20 ft)'],
          ['Unit', 'per kg'],
          ['Finish', 'Hot-Rolled MS'],
        ],
      },

      // --- Roofing Accessories ---
      {
        category: 'Roofing Accessories',
        name: 'Self-Drilling Roofing Screws (SDS)',
        sku: 'SVS-AC-501',
        description:
          'Hex-head zinc-coated self-drilling screws with EPDM waterproof washer for leak-free fixing of colour coated sheets onto steel purlins.',
        price: 420,
        unit: 'per box (100 pcs)',
        stock_status: 'In Stock',
        is_featured: 1,
        images: ['/images/cat-accessories.jpg'],
        specs: [
          ['Size', '12-14 x 25mm / 50mm / 75mm'],
          ['Thickness / Gauge', '#12 Heavy Duty Shank'],
          ['Grade', 'C1022 Carbon Steel + EPDM'],
          ['Length', '25 mm to 100 mm'],
          ['Unit', 'per box (100 pcs)'],
          ['Coating', 'Ruspert / Zinc Plated'],
        ],
      },
      {
        category: 'Roofing Accessories',
        name: 'Colour Coated Ridge Cap & Flashing',
        sku: 'SVS-AC-502',
        description:
          'Custom-bent PPGI ridge caps, corner flashings, barge boards, and gable trims matching your roofing sheet colour for complete weather sealing.',
        price: 165,
        unit: 'per piece (8 ft)',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-accessories.jpg', '/images/cat-roofing-sheets.jpg'],
        specs: [
          ['Size / Girth', '450 mm / 600 mm'],
          ['Thickness', '0.45 mm / 0.50 mm'],
          ['Grade', 'PPGI AZ150'],
          ['Length', '8 ft / 10 ft'],
          ['Unit', 'per piece (8 ft)'],
          ['Colours', 'Matches All Sheet Colours'],
        ],
      },
      {
        category: 'Roofing Accessories',
        name: 'GI J-Bolt & L-Bolt Fastener Set',
        sku: 'SVS-AC-503',
        description:
          'Galvanized J-bolts and L-bolts supplied with nuts and bitumen/EPDM sealing washers for fastening roofing sheets to tubular rafters.',
        price: 14,
        unit: 'per piece',
        stock_status: 'In Stock',
        is_featured: 0,
        images: ['/images/cat-accessories.jpg'],
        specs: [
          ['Size', '8 mm diameter'],
          ['Thickness', 'M8 Thread'],
          ['Grade', 'GI Class 4.6'],
          ['Length', '3" / 4" / 5" / 6"'],
          ['Unit', 'per piece'],
          ['Includes', 'Hex Nut + Metal & Rubber Washer'],
        ],
      },
      {
        category: 'Roofing Accessories',
        name: 'Industrial Turbo Air Ventilator',
        sku: 'SVS-AC-504',
        description:
          'Zero-electricity wind-driven stainless steel roof ventilator that exhausts trapped hot air, dust, and humidity from factories and godowns.',
        price: 1850,
        unit: 'per piece',
        stock_status: 'In Stock',
        is_featured: 1,
        images: ['/images/cat-accessories.jpg'],
        specs: [
          ['Size / Throat Dia', '24 inch (600 mm)'],
          ['Thickness', '0.50 mm Vanes'],
          ['Grade', 'SS 304 / Aluminium Base'],
          ['Bearing', 'Dual Sealed Ball Bearings'],
          ['Unit', 'per piece'],
          ['Includes', 'FRP Matching Roof Base Plate'],
        ],
      },
      {
        category: 'Roofing Accessories',
        name: 'PPGI Rainwater Gutter & Downpipe',
        sku: 'SVS-AC-505',
        description:
          'Heavy-gauge valley and eaves rainwater gutter channel crafted to handle heavy monsoon runoff across commercial and industrial roofs.',
        price: 290,
        unit: 'per meter',
        stock_status: 'Made to Order',
        is_featured: 0,
        images: ['/images/cat-accessories.jpg', '/images/hero-warehouse.jpg'],
        specs: [
          ['Size / Girth', '600 mm / 900 mm / Custom'],
          ['Thickness', '0.50 mm / 0.60 mm'],
          ['Grade', 'PPGI / Galvalume'],
          ['Length', '8 ft / 10 ft sections'],
          ['Unit', 'per meter'],
          ['Finish', 'Colour Coated / Bare'],
        ],
      },
    ];

    const insertProd = db.prepare(`
      INSERT OR IGNORE INTO products
        (category_id, name, slug, sku, description, price, unit, stock_status, is_featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertImg = db.prepare(`
      INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `);
    const insertSpec = db.prepare(`
      INSERT INTO product_specs (product_id, spec_key, spec_value, sort_order)
      VALUES (?, ?, ?, ?)
    `);

    const prodMap = {};
    for (const p of products) {
      const slug = slugify(p.name);
      const info = insertProd.run(
        catMap[p.category],
        p.name,
        slug,
        p.sku,
        p.description,
        p.price,
        p.unit,
        p.stock_status,
        p.is_featured
      );

      const prodRow = db.prepare('SELECT id FROM products WHERE sku = ?').get(p.sku);
      prodMap[p.sku] = { id: prodRow.id, name: p.name, price: p.price, unit: p.unit };

      if (info.changes > 0) {
        p.images.forEach((url, idx) => {
          insertImg.run(prodRow.id, url, `${p.name} - view ${idx + 1}`, idx === 0 ? 1 : 0, idx);
        });
        p.specs.forEach(([key, val], idx) => {
          insertSpec.run(prodRow.id, key, val, idx);
        });
      }
    }

    // ---------------- ENQUIRIES (spread across last 6 months for Chart.js) ----------------
    const existingEnqCount = db.prepare('SELECT COUNT(*) as c FROM enquiries').get().c;
    if (existingEnqCount === 0) {
      const insertEnq = db.prepare(`
        INSERT INTO enquiries (
          reference_no, user_id, type, status, customer_name, customer_phone, customer_email,
          delivery_location, required_date, custom_product_type, custom_dimensions,
          custom_quantity, custom_unit, message, quoted_total, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertItem = db.prepare(`
        INSERT INTO enquiry_items (
          enquiry_id, product_id, product_name_snapshot, quantity, unit, unit_price_snapshot
        ) VALUES (?, ?, ?, ?, ?, ?)
      `);
      const insertReply = db.prepare(`
        INSERT INTO enquiry_replies (enquiry_id, admin_id, message, quoted_price, status_after, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      const monthsAgo = (m, day = 12) => {
        const d = new Date();
        d.setMonth(d.getMonth() - m);
        d.setDate(day);
        return d.toISOString().slice(0, 19).replace('T', ' ');
      };

      const sampleEnquiries = [
        {
          ref: 'SVS-2026-1001',
          user: custRamesh.id,
          type: 'quotation',
          status: 'Completed',
          name: 'Ramesh Kumar',
          phone: '9842156789',
          email: 'ramesh@example.com',
          location: 'Kovai Road, Karur',
          reqDate: null,
          msg: 'Need PPGI sheets and SDS screws for a 2,400 sq.ft textile godown roof.',
          quotedTotal: 194500,
          date: monthsAgo(5, 8),
          items: [
            { sku: 'SVS-RS-101', qty: 2400 },
            { sku: 'SVS-AC-501', qty: 18 },
          ],
          reply: {
            msg: 'Final price includes loading and Karur local delivery. Material dispatched in 2 days.',
            price: 194500,
            status: 'Completed',
            date: monthsAgo(5, 10),
          },
        },
        {
          ref: 'SVS-2026-1002',
          user: custSenthil.id,
          type: 'bulk_order',
          status: 'Approved',
          name: 'Senthil Nathan',
          phone: '9789034521',
          email: 'senthil@example.com',
          location: 'Salem Bypass, Karur',
          reqDate: '2026-12-28',
          msg: 'Monthly bulk order for bus body framing hollow sections and MS angles.',
          quotedTotal: 256000,
          date: monthsAgo(4, 15),
          items: [
            { sku: 'SVS-SP-205', qty: 2000 },
            { sku: 'SVS-SS-401', qty: 1200 },
          ],
          reply: {
            msg: 'Bulk discount of Rs. 2/kg applied on both items. Confirm advance to schedule dispatch.',
            price: 256000,
            status: 'Approved',
            date: monthsAgo(4, 16),
          },
        },
        {
          ref: 'SVS-2026-1003',
          user: custPriya.id,
          type: 'custom_size',
          status: 'Quoted',
          name: 'Priya Constructions',
          phone: '9443218976',
          email: 'priya@example.com',
          location: 'Perundurai, Erode',
          reqDate: '2027-01-05',
          customType: 'PPGI Colour Coated Roofing Sheet',
          customDims: '22 ft x 3.28 ft, 0.50mm thickness (Royal Blue)',
          customQty: 45,
          customUnit: 'sheets',
          msg: 'Require single-piece cut sheets without overlap for warehouse shed.',
          quotedTotal: 252450,
          date: monthsAgo(3, 19),
          items: [],
          reply: {
            msg: 'We can profile-cut 22 ft single length in Royal Blue 0.50mm within 48 hours. Freight to Erode included.',
            price: 252450,
            status: 'Quoted',
            date: monthsAgo(3, 20),
          },
        },
        {
          ref: 'SVS-2026-1004',
          user: custRamesh.id,
          type: 'bulk_order',
          status: 'Quoted',
          name: 'Ramesh Kumar',
          phone: '9842156789',
          email: 'ramesh@example.com',
          location: 'Vellakovil, Tiruppur',
          reqDate: '2027-01-12',
          msg: 'Structural I-beams, channels, and purlins for spinning mill extension.',
          quotedTotal: 342000,
          date: monthsAgo(2, 11),
          items: [
            { sku: 'SVS-SS-403', qty: 3000 },
            { sku: 'SVS-SS-404', qty: 1500 },
          ],
          reply: {
            msg: 'ISMB 200 and Z-purlins are ready in stock at Anandankovil yard. Quote valid for 7 days.',
            price: 342000,
            status: 'Quoted',
            date: monthsAgo(2, 12),
          },
        },
        {
          ref: 'SVS-2026-1005',
          user: custPriya.id,
          type: 'quotation',
          status: 'In Review',
          name: 'Priya Constructions',
          phone: '9443218976',
          email: 'priya@example.com',
          location: 'Chinnadharapuram, Karur',
          reqDate: null,
          msg: 'Need Fe 550D TMT bars for residential villa foundation and ground slab.',
          quotedTotal: null,
          date: monthsAgo(1, 22),
          items: [
            { sku: 'SVS-TM-303', qty: 1500 },
            { sku: 'SVS-TM-304', qty: 900 },
          ],
          reply: {
            msg: 'Checking today\'s mill rate for Fe 550D bundle pricing. We will send final quote shortly.',
            price: null,
            status: 'In Review',
            date: monthsAgo(1, 23),
          },
        },
        {
          ref: 'SVS-2026-1006',
          user: custSenthil.id,
          type: 'quotation',
          status: 'Pending',
          name: 'Senthil Nathan',
          phone: '9789034521',
          email: 'senthil@example.com',
          location: 'Karur Industrial Estate',
          reqDate: null,
          msg: 'Looking for 4 turbo air ventilators and MS square pipes for paint booth shed.',
          quotedTotal: null,
          date: monthsAgo(0, Math.max(1, new Date().getDate() - 2)),
          items: [
            { sku: 'SVS-AC-504', qty: 4 },
            { sku: 'SVS-SP-201', qty: 650 },
          ],
          reply: null,
        },
      ];

      for (const e of sampleEnquiries) {
        const res = insertEnq.run(
          e.ref,
          e.user,
          e.type,
          e.status,
          e.name,
          e.phone,
          e.email,
          e.location || '',
          e.reqDate || null,
          e.customType || '',
          e.customDims || '',
          e.customQty || null,
          e.customUnit || '',
          e.msg,
          e.quotedTotal,
          e.date,
          e.reply ? e.reply.date : e.date
        );
        const enqId = res.lastInsertRowid;
        for (const it of e.items) {
          const p = prodMap[it.sku];
          if (p) {
            insertItem.run(enqId, p.id, p.name, it.qty, p.unit, p.price);
          }
        }
        if (e.reply) {
          insertReply.run(enqId, adminUser.id, e.reply.msg, e.reply.price, e.reply.status, e.reply.date);
        }
      }
    }

    // ---------------- FEEDBACK ----------------
    const existingFbCount = db.prepare('SELECT COUNT(*) as c FROM feedback').get().c;
    if (existingFbCount === 0) {
      const insertFb = db.prepare(`
        INSERT INTO feedback (user_id, product_id, feedback_type, rating, comment, is_approved)
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      insertFb.run(
        custRamesh.id,
        prodMap['SVS-RS-101'].id,
        'product',
        5,
        'Excellent PPGI sheet finish and exact custom length cutting. Delivered on time to our Karur warehouse site without a single scratch.',
        1
      );
      insertFb.run(
        custSenthil.id,
        prodMap['SVS-SP-205'].id,
        'product',
        5,
        'Consistent wall thickness on all bus body hollow sections. Sri Velan Steels is our go-to yard in Karur for monthly coach work.',
        1
      );
      insertFb.run(
        custPriya.id,
        null,
        'service',
        5,
        'Online quotation portal saves us so many phone calls! Got a transparent INR quote with freight details within 2 hours.',
        1
      );
      insertFb.run(
        custRamesh.id,
        prodMap['SVS-SS-403'].id,
        'product',
        4,
        'Good stock availability of ISMB beams and Z-purlins. Weighbridge slip matched perfectly with our calculations.',
        1
      );
      insertFb.run(
        custPriya.id,
        prodMap['SVS-TM-303'].id,
        'product',
        5,
        'Genuine Fe 550D TMT bars at competitive Karur rates. Helpful staff who guided us on exact rod counts for our slab.',
        1
      );
      // Pending review for admin moderation demo
      insertFb.run(
        custSenthil.id,
        prodMap['SVS-AC-504'].id,
        'product',
        4,
        'Turbo ventilator installation reduced shed heat noticeably. Waiting for two more pieces in next dispatch.',
        0
      );
    }

    // ---------------- SAMPLE WISHLIST ----------------
    const insertWish = db.prepare(`
      INSERT OR IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)
    `);
    insertWish.run(custRamesh.id, prodMap['SVS-RS-101'].id);
    insertWish.run(custRamesh.id, prodMap['SVS-AC-504'].id);
  });

  runSeed();

  // Print summary counts
  const counts = {};
  for (const t of [
    'users',
    'categories',
    'products',
    'product_images',
    'product_specs',
    'wishlist',
    'enquiries',
    'enquiry_items',
    'enquiry_replies',
    'feedback',
    'settings',
  ]) {
    counts[t] = db.prepare(`SELECT COUNT(*) as c FROM ${t}`).get().c;
  }

  console.log('\nSri Velan Steels and Roofing — Database Seed Complete');
  console.table(counts);
  console.log('Admin Login    : admin@srivelansteels.com / Admin@123');
  console.log('Customer Login : ramesh@example.com / Customer@123\n');
  closeDb();
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };
