const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173'],
  methods: ['GET', 'POST'],
  credentials: true
}));
app.use(express.json());

// Request Interceptor logging middleware
app.use((req, res, next) => {
  const authHeader = req.headers.authorization;
  const userEmail = req.headers['x-authenticated-user-email'];
  console.log(`\n[Backend Interceptor] [${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl}`);
  if (authHeader) {
    console.log(`  └─ Authorization: ${authHeader}`);
  } else {
    console.log(`  └─ Authorization: (None)`);
  }
  if (userEmail) {
    console.log(`  └─ Authenticated User Email: ${userEmail}`);
  }
  next();
});

/* --- MongoDB Connection --- */
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/thriftdakaits';

async function connectDB() {
  try {
    console.log(`Attempting connection to MongoDB at: ${MONGODB_URI}...`);
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 3000
    });
    console.log('Successfully connected to MongoDB.');
    await seedProducts();
  } catch (err) {
    console.warn(`Could not connect to MongoDB at ${MONGODB_URI} (${err.message}). Falling back to in-memory MongoDB...`);
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      const inMemoryUri = mongoServer.getUri();
      console.log('Spinning up in-memory MongoDB server...');

      await mongoose.disconnect();
      await mongoose.connect(inMemoryUri);
      console.log(`Successfully connected to in-memory MongoDB at ${inMemoryUri}`);
      await seedProducts();
    } catch (inMemoryErr) {
      console.error('Fatal: Failed to connect to both external and in-memory MongoDB:', inMemoryErr);
    }
  }
}

connectDB();

/* --- Mongoose Schemas & Models --- */

const ProductSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  shortVariant: { type: String, required: true },
  variant: { type: String, required: true },
  price: { type: String, required: true },
  priceVal: { type: Number, required: true },
  category: { type: String, required: true },
  era: { type: String, default: 'Vintage Archive' },
  conditionGrade: { type: String, default: '9/10' },
  featuredOnRail: { type: Boolean, default: false },
  stageBg: { type: String, default: '#23344d' },
  emblemLeft: { type: String, default: '#1226aa' },
  emblemRight: { type: String, default: '#0d1943' },
  dots: [{ type: String }],
  image: { type: String, required: true },
  sideImg: { type: String, required: true },
  frontImg: { type: String, required: true },
  cutoutImg: { type: String, required: true },
  lifestyleImg: { type: String },
  rating: { type: Number, default: 4.9 },
  reviews: { type: Number, default: 18 },
  stock: { type: Number, default: 3 },
  desc: { type: String, required: true },
  descP1: { type: String },
  bullets: [{ type: String }],
  descP2: { type: String },
  specs: { type: String },
  condition: { type: String },
  measurements: { type: String }
});

const Product = mongoose.model('Product', ProductSchema);

const UserSchema = new mongoose.Schema({
  id: { type: String, unique: true, default: () => `user-${Date.now()}-${Math.floor(Math.random() * 1000)}` },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true }
});

const User = mongoose.model('User', UserSchema);

const OrderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  customer: {
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    zip: { type: String, required: true }
  },
  items: [
    {
      id: { type: String, required: true },
      title: { type: String, required: true },
      price: { type: String, required: true },
      quantity: { type: Number, required: true }
    }
  ],
  totals: {
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true }
  },
  couponCode: { type: String, default: null },
  status: { type: String, default: 'Authenticated & Dispatched (Thrift Dakaits)' },
  createdAt: { type: Date, default: Date.now }
});

const Order = mongoose.model('Order', OrderSchema);

const MemberSchema = new mongoose.Schema({
  id: { type: String, default: () => `news-${Date.now()}` },
  email: { type: String, required: true, unique: true, lowercase: true },
  createdAt: { type: Date, default: Date.now }
});

const Member = mongoose.model('Member', MemberSchema);

// Thrift Dakaits Archival Catalog (6 Hang Rail Featured + 8 Expanded Archive Pieces)
const INITIAL_PRODUCTS = [
  {
    id: 'thrift-nike-t90',
    title: 'Nike Total 90 Track Jacket',
    shortVariant: 'Nike T90 Jacket',
    variant: 'Midnight Navy / Neon Volt · 2004 Total 90',
    price: '$179.00',
    priceVal: 179,
    category: 'Outerwear',
    era: 'A/W 2004 · Total 90',
    conditionGrade: '9.5/10',
    featuredOnRail: true,
    stageBg: '#23344d',
    emblemLeft: '#c8ff00',
    emblemRight: '#121e30',
    dots: ['#23344d', '#c8ff00'],
    image: '/assets/product-nike-t90-front.png',
    sideImg: '/assets/product-nike-t90-side.png',
    frontImg: '/assets/product-nike-t90-front.png',
    cutoutImg: '/assets/product-nike-t90-front.png',
    lifestyleImg: '/assets/thrift-product-8.jpg',
    rating: 4.9,
    reviews: 47,
    stock: 3,
    desc: 'Authentic 2004 Nike Total 90 football training jacket featuring embroidered T90 medallion and contrast volt collar.',
    descP1: 'An authentic 2000s Nike Total 90 football training jacket preserved in pristine vintage condition. Features the iconic embroidered T90 circular chest medallion, contrast volt collar lining, and breathable athletic mesh interior:',
    bullets: [
      'Chest / Pit-to-Pit: 22.5" (relaxed athletic fit)',
      'Length: 28.5" collar to bottom hem',
      "Tag Size: Men's M (true to size)",
      'Era: Autumn/Winter 2004 (Total 90 golden era)'
    ],
    descP2: 'Carefully hand-sourced by the Thrift Dakaits team. Each vintage item undergoes deep eco-sanitization and meticulous stitch-inspection to guarantee 100% authenticity and wearable longevity.',
    specs: 'Material: 100% Ripstop Nylon Shell · Lining: Polyester Airflow Mesh · Hardware: Full front zipper with branded Nike pull · Pockets: Dual zip-secured hand pockets.',
    condition: 'Condition Grade: 9.5/10 (Excellent Vintage). Original neck label, wash codes, and T90 embroidery fully intact with zero rips or fabric pulls.',
    measurements: 'Pit to pit: 22.5" · Length: 28.5" · Sleeve from neck seam: 31.0". Fits comfortably for M or slightly slim L.'
  },
  {
    id: 'thrift-adidas-climacool',
    title: 'Adidas ClimaCool Mock-Neck Pullover',
    shortVariant: 'Adidas ClimaCool',
    variant: 'Obsidian / Heather Grey · Thumbhole Tech',
    price: '$149.00',
    priceVal: 149,
    category: 'Tops',
    era: 'Late 2000s · ClimaCool',
    conditionGrade: '9.0/10',
    featuredOnRail: true,
    stageBg: '#d8dbdd',
    emblemLeft: '#1f2429',
    emblemRight: '#4f575e',
    dots: ['#1f2429', '#9ea4a9'],
    image: '/assets/product-adidas-front.png',
    sideImg: '/assets/product-adidas-side.png',
    frontImg: '/assets/product-adidas-front.png',
    cutoutImg: '/assets/product-adidas-front.png',
    lifestyleImg: '/assets/thrift-product-1.jpg',
    rating: 4.8,
    reviews: 34,
    stock: 4,
    desc: 'Late-2000s Adidas ClimaCool training pullover with ergonomic sleeve panelling, cuff thumbholes, and 3-stripes flank ribbing.',
    descP1: 'Late-2000s Adidas performance training pullover featuring ergonomic sleeve panelling, integrated cuff thumbholes, and signature 3-stripes ribbing running down the torso flanks:',
    bullets: [
      'Chest / Pit-to-Pit: 20.0" (contoured athletic stretch)',
      'Length: 27.0" shoulder to bottom hem',
      "Tag Size: Men's S/P (fits S–slim M)",
      'Tech: ClimaCool moisture-wicking technical weave'
    ],
    descP2: 'Preserved with crisp heat-pressed Adidas chest logo and original factory wash tag. Engineered for cold-weather layering or vintage Y2K streetwear styling.',
    specs: 'Material: 100% Technical ClimaCool Polyester · Collar: Raised mock turtleneck · Cuffs: Extended cuffs with thumbholes · Origin: Official Adidas Licensed.',
    condition: 'Condition Grade: 9/10. Elasticity completely responsive; no stains, snags, or collar warping.',
    measurements: 'Pit to pit: 20.0" · Length: 27.0" · Sleeve from collar: 30.5". Contoured athletic fit.'
  },
  {
    id: 'thrift-puma-polo',
    title: 'Puma Classic Piqué Performance Polo',
    shortVariant: 'Puma Piqué Polo',
    variant: 'Pure White / Core Black · Athletic Fit',
    price: '$119.00',
    priceVal: 119,
    category: 'Tops',
    era: 'Mid 2000s · Sportswear',
    conditionGrade: '9.0/10',
    featuredOnRail: true,
    stageBg: '#ebebeb',
    emblemLeft: '#000000',
    emblemRight: '#ffffff',
    dots: ['#ffffff', '#000000'],
    image: '/assets/product-puma-front.png',
    sideImg: '/assets/product-puma-side.png',
    frontImg: '/assets/product-puma-front.png',
    cutoutImg: '/assets/product-puma-front.png',
    lifestyleImg: '/assets/thrift-product-3.jpg',
    rating: 4.7,
    reviews: 28,
    stock: 5,
    desc: 'Timeless white Puma sportswear polo crafted from breathable cotton-poly piqué knit with embroidered black cat emblem.',
    descP1: 'Timeless Puma sportswear polo shirt crafted from breathable cotton-poly piqué knit. Features raised ribbed knit collar, tonal button placket, and high-density embroidered leaping cat chest emblem:',
    bullets: [
      'Chest / Pit-to-Pit: 19.5" (standard fit)',
      'Length: 28.0" collar to hem',
      "Tag Size: Men's S",
      'Details: Embroidered Puma Cat chest logo + woven side-tab label'
    ],
    descP2: 'A versatile wardrobe essential. Pristine white fabric with structural collar ribbing that sits sharp under jackets or over vintage denim.',
    specs: 'Material: 60% Cotton, 40% Polyester Piqué · Collar: Ribbed polo collar with dual-button placket · Branding: Contrast embroidered black Puma cat.',
    condition: 'Condition Grade: 9/10 (Crisp Vintage). Bright white with zero yellowing; all original buttons intact.',
    measurements: 'Pit to pit: 19.5" · Length: 28.0" · Shoulder seam: 17.5".'
  },
  {
    id: 'thrift-nike-running',
    title: 'Nike Running Dri-FIT Technical Tee',
    shortVariant: 'Nike Dri-FIT Tee',
    variant: 'Heather Charcoal / Reflective Swoosh',
    price: '$99.00',
    priceVal: 99,
    category: 'Tees',
    era: '2010s · Technical Archive',
    conditionGrade: '9.0/10',
    featuredOnRail: true,
    stageBg: '#383a3f',
    emblemLeft: '#e5e7eb',
    emblemRight: '#1f2937',
    dots: ['#2e3034', '#c5cbd3'],
    image: '/assets/product-nike-tee-front.png',
    sideImg: '/assets/product-nike-tee-side.png',
    frontImg: '/assets/product-nike-tee-front.png',
    cutoutImg: '/assets/product-nike-tee-front.png',
    lifestyleImg: '/assets/thrift-product-6.jpg',
    rating: 4.8,
    reviews: 39,
    stock: 6,
    desc: 'Ultra-lightweight Nike Running Dri-FIT tee with zonal ventilation mesh and 3M reflective chest detailing.',
    descP1: 'Ultra-lightweight Nike Running technical t-shirt engineered with zonal ventilation mesh across the chest and back. Features 3M reflective chest bars and reflective heat-transfer Swoosh for low-light visibility:',
    bullets: [
      'Chest / Pit-to-Pit: 23.5" (relaxed boxy drape)',
      'Length: 29.5" shoulder to hem',
      "Tag Size: Men's XL (TG / EG)",
      'Fabric: 91% Recycled Polyester, 9% Certified Organic Cotton'
    ],
    descP2: 'Breathable, featherweight grid knit with taped interior collar seams. Sourced from the Thrift Dakaits activewear archive.',
    specs: 'Material: 91% Recycled Poly, 9% Organic Cotton · Technology: Nike Dri-FIT Moisture Management · Details: 3M Reflective chest bars & Swoosh.',
    condition: 'Condition Grade: 9/10. Heat-sealed inner neck branding crisp; zero fabric pulls or loose hems.',
    measurements: 'Pit to pit: 23.5" · Length: 29.5" · Relaxed boxy athletic cut.'
  },
  {
    id: 'thrift-polo-ralph-lauren',
    title: 'Polo Ralph Lauren Custom Fit Striped Polo',
    shortVariant: 'Ralph Lauren Polo',
    variant: 'Vintage Ecru / Navy Horizontal Micro-Stripe',
    price: '$129.00',
    priceVal: 129,
    category: 'Tops',
    era: 'Mid 2000s · Ralph Lauren',
    conditionGrade: '9.0/10',
    featuredOnRail: true,
    stageBg: '#e8e2d8',
    emblemLeft: '#16233b',
    emblemRight: '#ded7cb',
    dots: ['#16233b', '#e8e2d8'],
    image: '/assets/product-ralph-lauren-front.png',
    sideImg: '/assets/product-ralph-lauren-side.png',
    frontImg: '/assets/product-ralph-lauren-front.png',
    cutoutImg: '/assets/product-ralph-lauren-front.png',
    lifestyleImg: '/assets/thrift-item-4.jpg',
    rating: 4.9,
    reviews: 52,
    stock: 3,
    desc: 'Authentic vintage Polo Ralph Lauren ecru and navy horizontal micro-stripe piqué polo with baby-blue embroidered pony.',
    descP1: 'Authentic vintage Polo Ralph Lauren custom fit short-sleeve piqué polo in classic ecru cream with horizontal navy micro-stripes. Features ribbed contrast navy under-collar, dual pearlized buttons, and signature baby-blue embroidered pony on left chest:',
    bullets: [
      'Chest / Pit-to-Pit: 21.0" (custom tailored fit)',
      'Length: 29.5" front hem / 31.0" dropped tennis tail',
      "Tag Size: Men's L (Custom Fit)",
      'Era: Mid-2000s Ralph Lauren Corp archive'
    ],
    descP2: '100% combed cotton piqué with tennis-tail split vented hem. Sourced by Thrift Dakaits and preserved in outstanding vintage shape.',
    specs: 'Material: 100% Combed Cotton Piqué · Collar: Ribbed fold-over collar with contrast backing · Embroidery: Signature Ralph Lauren polo player.',
    condition: 'Condition Grade: 9/10 (Superb Vintage). Crisp fabric, fully intact navy contrast undercollar, zero thread pulls.',
    measurements: 'Pit to pit: 21.0" · Front length: 29.5" · Dropped tennis tail: 31.0".'
  },
  {
    id: 'thrift-carhartt-detroit',
    title: 'Vintage Carhartt Washed Detroit Jacket',
    shortVariant: 'Carhartt Detroit Jacket',
    variant: 'Washed Charcoal Black / Dark Brown Corduroy Collar',
    price: '$189.00',
    priceVal: 189,
    category: 'Outerwear',
    era: '1990s · Made in USA',
    conditionGrade: '9.3/10',
    featuredOnRail: true,
    stageBg: '#242426',
    emblemLeft: '#d4a373',
    emblemRight: '#1a1a1a',
    dots: ['#242426', '#d4a373'],
    image: '/assets/product-detroit-jacket-front.png',
    sideImg: '/assets/product-detroit-jacket-side.png',
    frontImg: '/assets/product-detroit-jacket-front.png',
    cutoutImg: '/assets/product-detroit-jacket-front.png',
    lifestyleImg: '/assets/product-detroit-jacket-front.jpg',
    rating: 5.0,
    reviews: 64,
    stock: 2,
    desc: 'Iconic 1990s Made in USA Carhartt Detroit work jacket in 12oz washed duck canvas with corduroy collar and blanket lining.',
    descP1: 'An iconic 1990s Carhartt Detroit work jacket crafted from heavyweight 12oz ring-spun duck canvas with a soft blanket-lined interior and contrast dark brown corduroy collar. Naturally distressed with authentic vintage streetwear patina:',
    bullets: [
      'Chest / Pit-to-Pit: 24.5" (authentic boxy chore silhouette)',
      'Length: 26.5" collar to bottom hem',
      "Tag Size: Men's L (Made in USA)",
      'Details: Heavy 12oz washed duck canvas, corduroy collar, heavy brass zipper'
    ],
    descP2: 'A timeless staple in vintage workwear and modern streetwear. Features heavy-duty brass zipper, zippered left chest pocket, dual welt hand pockets, and adjustable snap cuffs.',
    specs: 'Material: 100% Heavy Cotton Duck Canvas · Collar: 100% Cotton Corduroy · Lining: Blanket Weave · Hardware: Heavy Carhartt Brass Zip.',
    condition: 'Condition Grade: 9.3/10 (Superb Vintage Patina). Clean natural wash fade; zero holes, tears, or zipper flaws.',
    measurements: 'Pit to pit: 24.5" · Length: 26.5" · Boxy cropped workwear fit.'
  },
  {
    id: 'thrift-tnf-shorts',
    title: 'The North Face Trail Cargo Shorts',
    shortVariant: 'TNF Trail Shorts',
    variant: 'Slate Charcoal Nylon · Technical Utility',
    price: '$119.00',
    priceVal: 119,
    category: 'Bottoms',
    era: '2000s · Gorpcore Archive',
    conditionGrade: '9.2/10',
    featuredOnRail: false,
    stageBg: '#2d333b',
    emblemLeft: '#9ca3af',
    emblemRight: '#111827',
    dots: ['#2d333b', '#9ca3af'],
    image: '/assets/product-tnf-shorts-front.png',
    sideImg: '/assets/product-tnf-shorts-side.png',
    frontImg: '/assets/product-tnf-shorts-front.png',
    cutoutImg: '/assets/product-tnf-shorts-front.png',
    lifestyleImg: '/assets/thrift-item-10.jpg',
    rating: 4.8,
    reviews: 22,
    stock: 4,
    desc: 'Quick-dry ripstop trail shorts from The North Face featuring embroidered thigh logo, elasticated waist, and articulated gusset seams.',
    descP1: 'Archival The North Face utility trail shorts constructed from lightweight slate-charcoal technical nylon. Built with articulated seam paneling, dual hand pockets, and subtle tonal TNF embroidery:',
    bullets: [
      'Waist: 32"–34" elasticated comfort band',
      'Outseam: 19.5" relaxed knee-grazing length',
      "Tag Size: Men's M / 33",
      'Details: Metal snap closure, zippered trail pocket, embroidered TNF logo'
    ],
    descP2: 'Sourced directly for our gorpcore and outdoor vintage rotation. Fully laundered and inspected for zero hardware wear.',
    specs: 'Material: 100% Quick-Dry Technical Nylon · Closure: Branded metal snap + zip fly · Pockets: Deep angled hand pockets.',
    condition: 'Condition Grade: 9.2/10 (Clean Vintage). Original inner TNF woven & care tags crisp and legible.',
    measurements: 'Waist: 32–34" · Outseam: 19.5" · Inseam: 8.5".'
  },
  {
    id: 'thrift-compass-hoodie',
    title: 'Washed Noir Compass Heavyweight Hoodie',
    shortVariant: 'Noir Compass Hoodie',
    variant: 'Faded Charcoal Black · Center Star Emblem',
    price: '$135.00',
    priceVal: 135,
    category: 'Hoodies',
    era: 'Archival Streetwear',
    conditionGrade: '9.4/10',
    featuredOnRail: false,
    stageBg: '#1c1d20',
    emblemLeft: '#f3efe6',
    emblemRight: '#111111',
    dots: ['#1c1d20', '#f3efe6'],
    image: '/assets/hang-front-black-hoodie.jpg',
    sideImg: '/assets/hang-front-black-hoodie.jpg',
    frontImg: '/assets/hang-front-black-hoodie.jpg',
    cutoutImg: '/assets/hang-front-black-hoodie.jpg',
    lifestyleImg: '/assets/hang-front-black-hoodie.jpg',
    rating: 4.9,
    reviews: 31,
    stock: 3,
    desc: 'Heavyweight 480gsm sun-faded black pullover hoodie featuring cream compass rose chest print and boxy drop-shoulder drape.',
    descP1: 'Sun-faded charcoal black pullover hoodie milled from dense 480gsm French terry cotton. Anchored by a crisp off-white compass rose chest motif, double-lined hood, and wide kangaroo pocket:',
    bullets: [
      'Chest / Pit-to-Pit: 24.0" (boxy drop-shoulder fit)',
      'Length: 27.5" collar to ribbed hem',
      "Tag Size: Men's L",
      'Details: Metal-tipped drawcords, heavyweight 2x2 ribbed cuffs'
    ],
    descP2: 'Garment-dyed wash creates natural charcoal highs and lows along the seams for authentic lived-in character.',
    specs: 'Material: 100% Heavyweight 480gsm Combed Cotton · Fit: Boxy Drop-Shoulder · Print: Water-based soft-hand compass screenprint.',
    condition: 'Condition Grade: 9.4/10. Dense fabric structure with firm waist and sleeve ribbing.',
    measurements: 'Pit to pit: 24.0" · Length: 27.5" · Shoulder: 23.0".'
  },
  {
    id: 'thrift-forest-hoodie',
    title: 'Vintage Forest Fleece Pullover Hoodie',
    shortVariant: 'Forest Fleece Hoodie',
    variant: 'Deep Pine Green · Raglan Heavy Fleece',
    price: '$105.00',
    priceVal: 105,
    category: 'Hoodies',
    era: 'Late 90s · Athletic Fleece',
    conditionGrade: '9.1/10',
    featuredOnRail: false,
    stageBg: '#1b3b2b',
    emblemLeft: '#6ee7b7',
    emblemRight: '#0f291e',
    dots: ['#1b3b2b', '#e5e7eb'],
    image: '/assets/hang-front-green-hoodie.jpg',
    sideImg: '/assets/hang-side-green-hoodie.jpg',
    frontImg: '/assets/hang-front-green-hoodie.jpg',
    cutoutImg: '/assets/hang-front-green-hoodie.jpg',
    lifestyleImg: '/assets/hang-side-green-hoodie.jpg',
    rating: 4.7,
    reviews: 19,
    stock: 4,
    desc: 'Deep forest green raglan-sleeve fleece hoodie with double-layer hood, metal aglets, and brushed interior.',
    descP1: 'Rich pine-green pullover hoodie featuring comfortable raglan shoulder construction and plush brushed cotton-fleece backing. Clean minimalist silhouette built for daily layering:',
    bullets: [
      'Chest / Pit-to-Pit: 23.0" (relaxed raglan cut)',
      'Length: 28.0" back collar to hem',
      "Tag Size: Men's L",
      'Details: Raglan sleeves, tonal metal-tipped drawcords, deep front pouch'
    ],
    descP2: 'Eco-sanitized and steamed by Thrift Dakaits for crisp hand-feel and immediate wearability.',
    specs: 'Material: 85% Cotton, 15% Poly Heavy Brushed Fleece · Construction: Raglan sleeve seams with double-needle coverstitch.',
    condition: 'Condition Grade: 9.1/10. Rich saturated green dye with zero fading patches or pilling.',
    measurements: 'Pit to pit: 23.0" · Length: 28.0".'
  },
  {
    id: 'thrift-heather-hoodie',
    title: 'Streetwear Heavy Loopback Grey Hoodie',
    shortVariant: 'Loopback Grey Hoodie',
    variant: 'Marled Heather Ash · Heritage Cut',
    price: '$115.00',
    priceVal: 115,
    category: 'Hoodies',
    era: '2000s · Loopback Staple',
    conditionGrade: '9.3/10',
    featuredOnRail: false,
    stageBg: '#c8ccd0',
    emblemLeft: '#374151',
    emblemRight: '#f9fafb',
    dots: ['#9ca3af', '#374151'],
    image: '/assets/hang-front-grey-hoodie.jpg',
    sideImg: '/assets/hang-side-grey-hoodie.jpg',
    frontImg: '/assets/hang-front-grey-hoodie.jpg',
    cutoutImg: '/assets/hang-front-grey-hoodie.jpg',
    lifestyleImg: '/assets/hang-side-grey-hoodie.jpg',
    rating: 4.8,
    reviews: 27,
    stock: 5,
    desc: 'Classic marled heather grey heavyweight hoodie with double-lined structured hood and thick athletic ribbing.',
    descP1: 'An essential marled heather grey pullover hoodie showcasing classic vintage athletic proportions. Built with a self-standing structured hood, wide kangaroo pocket, and thick waist ribbing:',
    bullets: [
      'Chest / Pit-to-Pit: 23.5" (classic boxy fit)',
      'Length: 27.5" collar to hem',
      "Tag Size: Men's L",
      'Fabric: Heavy loopback heather cotton jersey'
    ],
    descP2: 'Pairs effortlessly with vintage denim, track pants, or layered beneath a Carhartt work jacket.',
    specs: 'Material: 100% Heavy Loopback Cotton · Hardware: Braided cotton drawcords · Seams: Reinforced flatlock athletic stitching.',
    condition: 'Condition Grade: 9.3/10. Spotless heather knit with crisp neck label.',
    measurements: 'Pit to pit: 23.5" · Length: 27.5".'
  },
  {
    id: 'thrift-track-navy',
    title: '90s Winged Crest Navy Track Jacket',
    shortVariant: 'Winged Track Jacket',
    variant: 'Deep Navy / Crimson & Cream Sleeve Tape',
    price: '$85.00',
    priceVal: 85,
    category: 'Outerwear',
    era: '1990s · Retro Track',
    conditionGrade: '9.0/10',
    featuredOnRail: false,
    stageBg: '#162447',
    emblemLeft: '#dc2626',
    emblemRight: '#ffffff',
    dots: ['#162447', '#dc2626'],
    image: '/assets/hang-front-track-jacket.jpg',
    sideImg: '/assets/hang-side-track-jacket.jpg',
    frontImg: '/assets/hang-front-track-jacket.jpg',
    cutoutImg: '/assets/hang-front-track-jacket.jpg',
    lifestyleImg: '/assets/hang-side-track-jacket.jpg',
    rating: 4.8,
    reviews: 25,
    stock: 3,
    desc: 'Retro 90s navy zip-up track jacket accented with crimson-and-white shoulder stripes and embroidered winged crest.',
    descP1: 'Retro 1990s tricot track jacket in deep navy with bold twin-tone red and cream racing stripes down each raglan sleeve and a crisp winged S chest crest:',
    bullets: [
      'Chest / Pit-to-Pit: 21.5" (vintage athletic cut)',
      'Length: 27.0" collar to hem',
      "Tag Size: Men's M",
      'Details: Stand-up rib collar, full-zip front, striped raglan sleeve taping'
    ],
    descP2: 'Clean vintage silhouette ideal for terrace and 90s sportswear styling.',
    specs: 'Material: 100% Heavyweight Tricot Polyester · Collar: Ribbed funnel neck · Trim: Woven red/white sleeve stripe panels.',
    condition: 'Condition Grade: 9/10. Smooth zipper action, bright sleeve stripes, and crisp embroidery.',
    measurements: 'Pit to pit: 21.5" · Length: 27.0".'
  },
  {
    id: 'thrift-adidas-polo',
    title: 'Adidas Originals Colorblock Piqué Polo',
    shortVariant: 'Adidas Trefoil Polo',
    variant: 'Deep Petrol / Chalk White · Trefoil Archive',
    price: '$95.00',
    priceVal: 95,
    category: 'Tops',
    era: '2000s · Adidas Originals',
    conditionGrade: '9.0/10',
    featuredOnRail: false,
    stageBg: '#1c3342',
    emblemLeft: '#1226aa',
    emblemRight: '#f3f4f6',
    dots: ['#1c3342', '#f3f4f6'],
    image: '/assets/thrift-item-12.jpg',
    sideImg: '/assets/thrift-item-12.jpg',
    frontImg: '/assets/thrift-item-12.jpg',
    cutoutImg: '/assets/thrift-item-12.jpg',
    lifestyleImg: '/assets/thrift-item-12.jpg',
    rating: 4.7,
    reviews: 16,
    stock: 4,
    desc: 'Archive Adidas Originals blue-label polo featuring colorblocked dark petrol chest panel, chalk white lower body, and Trefoil crest.',
    descP1: 'Authentic Adidas Originals blue-label archive polo combining a deep petrol-navy upper yoke with crisp chalk white cotton piqué lower body and embroidered black Trefoil emblem:',
    bullets: [
      'Chest / Pit-to-Pit: 21.0" (classic fit)',
      'Length: 28.5" collar to hem',
      'Tag Size: 100 / L',
      'Details: Signature blue Adidas Originals woven neck tag, contrast collar'
    ],
    descP2: 'Clean terracewear staple authenticated and steamed in our curation studio.',
    specs: 'Material: 100% Cotton Piqué · Label: Adidas Originals Blue Label · Embroidery: Black Trefoil chest mark.',
    condition: 'Condition Grade: 9/10. Crisp woven neck tag and vibrant contrast colorblocking.',
    measurements: 'Pit to pit: 21.0" · Length: 28.5".'
  },
  {
    id: 'thrift-chore-denim',
    title: 'Washed Charcoal Selvedge Chore Jacket',
    shortVariant: 'Charcoal Chore Jacket',
    variant: 'Acid-Wash Black Denim · Utility Pockets',
    price: '$149.00',
    priceVal: 149,
    category: 'Outerwear',
    era: '1990s · Workwear',
    conditionGrade: '9.4/10',
    featuredOnRail: false,
    stageBg: '#27272a',
    emblemLeft: '#a1a1aa',
    emblemRight: '#18181b',
    dots: ['#27272a', '#a1a1aa'],
    image: '/assets/hang-side-black-jacket.jpg',
    sideImg: '/assets/hang-side-black-jacket.jpg',
    frontImg: '/assets/hang-side-black-jacket.jpg',
    cutoutImg: '/assets/hang-side-black-jacket.jpg',
    lifestyleImg: '/assets/hang-side-black-jacket.jpg',
    rating: 4.9,
    reviews: 21,
    stock: 2,
    desc: 'Heavy 14oz washed charcoal denim chore coat with triple patch utility pockets, metal shank buttons, and articulated sleeves.',
    descP1: 'Heavyweight 14oz washed black denim chore jacket broken in with natural salt-and-pepper sleeve fades. Features reinforced patch pockets, tonal bar-tack stitching, and matte metal shank buttons:',
    bullets: [
      'Chest / Pit-to-Pit: 23.5" (structured chore fit)',
      'Length: 28.0" collar to hem',
      "Tag Size: Men's L",
      'Details: Triple utility patch pockets, adjustable waist tabs'
    ],
    descP2: 'Rugged vintage workwear cut built to last decades more.',
    specs: 'Material: 100% 14oz Ring-Spun Cotton Denim · Hardware: Matte pewter shank buttons · Pockets: Chest patch + twin hip utility pockets.',
    condition: 'Condition Grade: 9.4/10. Authentic natural fade with zero fraying or button wear.',
    measurements: 'Pit to pit: 23.5" · Length: 28.0".'
  },
  {
    id: 'thrift-graphic-tee',
    title: 'Faded Black Archival Graphic Tee',
    shortVariant: 'Vintage Graphic Tee',
    variant: 'Sun-Faded Charcoal · Single-Stitch Inspired',
    price: '$68.00',
    priceVal: 68,
    category: 'Tees',
    era: 'Late 90s · Street Graphic',
    conditionGrade: '8.9/10',
    featuredOnRail: false,
    stageBg: '#1f2023',
    emblemLeft: '#d97706',
    emblemRight: '#111827',
    dots: ['#1f2023', '#d97706'],
    image: '/assets/hang-side-black-tee.jpg',
    sideImg: '/assets/hang-side-black-tee.jpg',
    frontImg: '/assets/hang-side-black-tee.jpg',
    cutoutImg: '/assets/hang-side-black-tee.jpg',
    lifestyleImg: '/assets/hang-side-black-tee.jpg',
    rating: 4.8,
    reviews: 29,
    stock: 5,
    desc: 'Heavyweight sun-faded charcoal jersey t-shirt with naturally crackled multi-color retro chest graphic.',
    descP1: 'Heavyweight sun-faded black cotton t-shirt displaying authentic crackled retro plastisol chest artwork and boxy vintage sleeve proportions:',
    bullets: [
      'Chest / Pit-to-Pit: 22.5" (boxy vintage L)',
      'Length: 28.5" collar to bottom hem',
      "Tag Size: Men's L",
      'Details: Thick ribbed crew collar, washed charcoal fade'
    ],
    descP2: 'Sourced for everyday rotation with true 90s boxy shoulder drop.',
    specs: 'Material: 100% Heavyweight Combed Cotton · Collar: Thick 1-inch ribbed neckline · Graphic: Vintage-distressed front print.',
    condition: 'Condition Grade: 8.9/10. Soft broken-in cotton hand with natural graphic patina.',
    measurements: 'Pit to pit: 22.5" · Length: 28.5".'
  }
];

// Seed function
async function seedProducts() {
  try {
    const count = await Product.countDocuments();
    if (count === 0) {
      console.log('Seeding Thrift Dakaits archival products database...');
      await Product.insertMany(INITIAL_PRODUCTS);
      console.log('Products catalog successfully seeded!');
    }
  } catch (error) {
    console.error('Error seeding products:', error);
  }
}

/* --- API Endpoints --- */

// Get Products Catalog
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find({});
    res.status(200).json({
      success: true,
      data: products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve products catalog.'
    });
  }
});

// Authentication: SignUp
app.post('/api/auth/signup', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and password coordinates are required.'
    });
  }

  try {
    const exists = await User.findOne({ email: email.toLowerCase() });

    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email is already registered.'
      });
    }

    const newUser = new User({
      name,
      email: email.toLowerCase(),
      password
    });

    await newUser.save();

    res.status(201).json({
      success: true,
      message: 'Account successfully registered.',
      data: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email
      }
    });
  } catch (error) {
    console.error('SignUp Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to register account.'
    });
  }
});

// Authentication: Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required.'
    });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user || user.password !== password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email coordinates or password combination.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed.'
    });
  }
});

// Post Order Checkout (Inventory reduction rules applied)
app.post('/api/orders', async (req, res) => {
  const { customer, items, subtotal, discount, total, couponCode } = req.body;

  if (!customer || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Customer information and order items are required.'
    });
  }

  try {
    const productUpdates = [];
    for (const orderItem of items) {
      const product = await Product.findOne({ id: orderItem.id });
      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product ${orderItem.title} not found in archive database.`
        });
      }
      if (product.stock < orderItem.quantity) {
        return res.status(409).json({
          success: false,
          message: `Insufficient stock for ${product.title}. Only ${product.stock} piece(s) remaining.`
        });
      }
      productUpdates.push({ product, quantity: orderItem.quantity });
    }

    for (const update of productUpdates) {
      update.product.stock -= update.quantity;
      await update.product.save();
    }

    const newOrder = new Order({
      orderId: `TD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      customer: {
        name: customer.name,
        email: customer.email.toLowerCase(),
        address: customer.address,
        city: customer.city,
        zip: customer.zip
      },
      items: items.map(i => ({
        id: i.id,
        title: i.title,
        price: i.price,
        quantity: i.quantity
      })),
      totals: {
        subtotal,
        discount: discount || 0,
        total
      },
      couponCode: couponCode || null,
      status: 'Authenticated & Dispatched (Thrift Dakaits)'
    });

    await newOrder.save();

    res.status(201).json({
      success: true,
      message: 'Order registered successfully and archival piece reserved.',
      data: newOrder
    });
  } catch (error) {
    console.error('[Orders] Error processing order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save order details.'
    });
  }
});

// Get Order History for a specific User
app.get('/api/orders/history', async (req, res) => {
  const email = req.query.email || req.headers['x-authenticated-user-email'];

  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Email parameter or X-Authenticated-User-Email header is required.'
    });
  }

  try {
    const userOrders = await Order.find({ 'customer.email': email.toLowerCase() });
    res.status(200).json({
      success: true,
      data: userOrders
    });
  } catch (error) {
    console.error('[OrderHistory] Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve order history.'
    });
  }
});

// Post Newsletter / Drop Circle Join
app.post('/api/members', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Email address is required.'
    });
  }

  try {
    const existing = await Member.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'Email already registered on the archival drop list.'
      });
    }

    const newJoin = new Member({
      email: email.toLowerCase()
    });
    await newJoin.save();

    res.status(201).json({
      success: true,
      message: 'Welcome to the Thrift Dakaits drop circle. Early access enabled.'
    });
  } catch (error) {
    console.error('[Newsletter] Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to subscribe email.'
    });
  }
});

app.listen(PORT, () => {
  console.log(`Thrift Dakaits Archival API running on http://localhost:${PORT}`);
});
