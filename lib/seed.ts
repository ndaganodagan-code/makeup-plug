import { handbagProducts } from "./handbags";
import { asset } from "./site";
import type {
  Availability, Category, CourseSettings, GalleryImage, Product, Service, SiteSettings, Testimonial, Promotion,
} from "./types";

export const IMG = {
  glamSmoky: asset("/images/glam-smoky.webp"),
  editorialRose: asset("/images/editorial-rose.webp"),
  editorialPink: asset("/images/editorial-pink.webp"),
  editorialGems: asset("/images/editorial-gems.webp"),
  naturalFloral: asset("/images/natural-floral.webp"),
  bridalStanding: asset("/images/bridal-standing.webp"),
  bridalPortrait: asset("/images/bridal-portrait.webp"),
  bridalSeated: asset("/images/bridal-seated.webp"),
  logo: asset("/images/logo.webp"),
  mark: asset("/images/logo-mark.webp"),
};

export const defaultSettings: SiteSettings = {
  businessName: "The Makeup Plug 256",
  phone: "0706547110",
  whatsapp: "256706547110",
  email: "namwanjejesca17@gmail.com",
  address: "Kooki Towers, Level 4, Shop No. 472, Kampala, Uganda",
  mapQuery: "Kooki Towers, Kampala, Uganda",
  tiktok: "makeupplug256",
  instagram: "makeup_plug_studio",
  hours: [
    { day: "Monday – Saturday", time: "Set your hours in the admin dashboard" },
    { day: "Sunday", time: "By appointment" },
  ],
  heroImage: IMG.glamSmoky,
  heroTitle: "YOUR BEAUTY, OUR PASSION.",
  heroText:
    "Discover professional makeup services, personalised makeup training, stylish handbags and beauty essentials. Everything you need to look beautiful, feel confident and express your style.",
  deliveryFee: 0,
  deliveryNote: "Delivery fees within Kampala are confirmed with you on WhatsApp before dispatch. Collection from our Kooki Towers shop is free.",
  aboutText:
    "The Makeup Plug 256 is a Kampala beauty studio and boutique at Kooki Towers. We create flawless looks for every occasion, from soft everyday glam to bridal and editorial makeup, teach the craft through personal one-on-one training, and curate handbags and cosmetics so you can carry your confidence everywhere you go.",
};

export const defaultServices: Service[] = [
  {
    id: "svc-simple-glam",
    slug: "simple-glam",
    name: "Simple Glam",
    price: 50000,
    tagline: "Natural, polished, effortless.",
    description:
      "A beautiful, elegant and effortless makeup look for clients who love a natural yet polished appearance.",
    inclusions: [
      "Skin preparation",
      "Natural foundation application",
      "Concealer and powder",
      "Light eye makeup",
      "Brow definition",
      "Lip application",
      "Finishing and setting",
    ],
    image: IMG.naturalFloral,
    isMobile: false,
    active: true,
    sort: 1,
  },
  {
    id: "svc-extra-glam",
    slug: "extra-glam",
    name: "Extra Glam",
    price: 70000,
    tagline: "Defined, dramatic, unforgettable.",
    description:
      "An enhanced glam experience for clients who want a more defined, polished and glamorous appearance.",
    inclusions: [
      "Skin preparation",
      "Flawless foundation application",
      "Concealer and setting powder",
      "Defined eyebrows",
      "Enhanced eyeshadow",
      "Eyeliner",
      "False lashes",
      "Contouring and highlighting",
      "Lip definition",
      "Professional finishing",
    ],
    image: IMG.glamSmoky,
    isMobile: false,
    active: true,
    sort: 2,
  },
  {
    id: "svc-desired-location",
    slug: "desired-location",
    name: "Desired Location – We Come to You",
    price: 120000,
    tagline: "Our mobile makeup service.",
    description:
      "Enjoy professional makeup services at your preferred location. We bring the beauty experience to you, whether at home, a hotel or your event venue.",
    inclusions: [
      "Professional makeup application",
      "Skin preparation",
      "Choice of makeup finish",
      "Professional finishing and setting",
      "Makeup service at your preferred location",
    ],
    image: IMG.bridalPortrait,
    isMobile: true,
    active: true,
    sort: 3,
  },
  {
    id: "svc-photoshoot",
    slug: "photoshoot-makeup",
    name: "Photoshoot Makeup",
    price: 100000,
    tagline: "Camera-ready from every angle.",
    description:
      "Professional camera-ready makeup designed to enhance your features and create a flawless appearance for photoshoots, portraits and creative projects.",
    inclusions: [
      "Skin preparation",
      "Professional complexion application",
      "Contouring and highlighting",
      "Defined eye makeup",
      "Professional finishing",
      "Camera-ready makeup application",
    ],
    image: IMG.editorialRose,
    isMobile: false,
    active: true,
    sort: 4,
  },
];

export const defaultCourse: CourseSettings = {
  name: "The Makeup Plug – Full Makeup Course",
  price: 800000,
  description:
    "Learn the art of makeup through personalised, practical training. The Makeup Plug Full Makeup Course is designed to help you understand makeup products, master application techniques and develop confidence in creating beautiful makeup looks.",
  duration: "",
  certification: "",
  availability: "Training dates are arranged individually. Send your preferred dates and we will confirm a schedule with you.",
  modules: [
    { title: "Introduction to Makeup", topics: ["Understanding makeup products", "Makeup tools and brushes", "Understanding different skin types", "Makeup hygiene and sanitation"] },
    { title: "Skin Preparation", topics: ["Skin preparation techniques", "Understanding primers", "Moisturising and preparing the skin", "Product selection"] },
    { title: "Complexion", topics: ["Foundation selection", "Foundation matching", "Foundation application", "Concealer techniques", "Powder application"] },
    { title: "Eyebrows and Eyes", topics: ["Eyebrow shaping and definition", "Eyeshadow application", "Eyeshadow blending", "Eyeliner application", "False lash application"] },
    { title: "Face Definition", topics: ["Contouring", "Highlighting", "Blush application", "Face shaping techniques"] },
    { title: "Lips and Finishing", topics: ["Lip preparation", "Lip liner techniques", "Lipstick and gloss application", "Setting and finishing techniques"] },
    { title: "Makeup Styles", topics: ["Simple glam", "Extra glam", "Soft glam", "Full glam", "Special occasion makeup"] },
    { title: "Practical Assessment", topics: ["Guided makeup application", "Practical assignments", "Complete makeup look", "Final practical assessment"] },
  ],
};

export const defaultAvailability: Availability = {
  weekly: {
    "0": ["10:00", "12:00", "14:00"],
    "1": ["08:00", "10:00", "12:00", "14:00", "16:00"],
    "2": ["08:00", "10:00", "12:00", "14:00", "16:00"],
    "3": ["08:00", "10:00", "12:00", "14:00", "16:00"],
    "4": ["08:00", "10:00", "12:00", "14:00", "16:00"],
    "5": ["06:00", "08:00", "10:00", "12:00", "14:00", "16:00"],
    "6": ["05:00", "06:00", "08:00", "10:00", "12:00", "14:00", "16:00"],
  },
  blockedDates: [],
};

export const GALLERY_CATEGORIES = [
  "Simple Glam",
  "Extra Glam",
  "Bridal Makeup",
  "Graduation Makeup",
  "Photoshoot Makeup",
  "Special Occasion Makeup",
];

export const defaultGallery: GalleryImage[] = [
  { id: "g1", src: IMG.glamSmoky, category: "Extra Glam", caption: "Soft smoky glam with lashes", sort: 1 },
  { id: "g2", src: IMG.editorialRose, category: "Photoshoot Makeup", caption: "Rose-gold editorial eyes", sort: 2 },
  { id: "g3", src: IMG.bridalPortrait, category: "Bridal Makeup", caption: "Radiant bridal glow", sort: 3 },
  { id: "g4", src: IMG.editorialPink, category: "Photoshoot Makeup", caption: "Sculpted studio glam", sort: 4 },
  { id: "g5", src: IMG.naturalFloral, category: "Simple Glam", caption: "Fresh natural glam", sort: 5 },
  { id: "g6", src: IMG.bridalStanding, category: "Bridal Makeup", caption: "Bridal reception look", sort: 6 },
  { id: "g7", src: IMG.editorialGems, category: "Special Occasion Makeup", caption: "Gem-accented eyes", sort: 7 },
  { id: "g8", src: IMG.bridalSeated, category: "Special Occasion Makeup", caption: "Evening elegance", sort: 8 },
];

export const defaultCategories: Category[] = [
  { id: "c-ladies", name: "Ladies' handbags", group: "handbags" },
  { id: "c-shoulder", name: "Shoulder bags", group: "handbags" },
  { id: "c-tote", name: "Tote bags", group: "handbags" },
  { id: "c-crossbody", name: "Crossbody bags", group: "handbags" },
  { id: "c-fashion", name: "Fashion handbags", group: "handbags" },
  { id: "c-foundation", name: "Foundation", group: "cosmetics" },
  { id: "c-concealer", name: "Concealer", group: "cosmetics" },
  { id: "c-lipstick", name: "Lipstick", group: "cosmetics" },
  { id: "c-gloss", name: "Lip gloss", group: "cosmetics" },
  { id: "c-mascara", name: "Mascara", group: "cosmetics" },
  { id: "c-eyeliner", name: "Eyeliner", group: "cosmetics" },
  { id: "c-brushes", name: "Makeup brushes", group: "cosmetics" },
  { id: "c-powder", name: "Face powder", group: "cosmetics" },
  { id: "c-skincare", name: "Skincare products", group: "cosmetics" },
  { id: "c-accessories", name: "Beauty accessories", group: "cosmetics" },
];

const now = new Date().toISOString();
const p = (o: Partial<Product> & Pick<Product, "id" | "name" | "group" | "category" | "price">): Product => ({
  slug: o.id,
  description: "",
  images: [],
  variants: [],
  stock: 5,
  isNew: false,
  bestSeller: false,
  active: true,
  createdAt: now,
  ...o,
});

// Real handbags (lib/handbags.ts) plus SAMPLE cosmetics for the demo only. The cosmetics carry
// no photos on purpose: the owner uploads real photos in Admin → Products and replaces these.
export const sampleProducts: Product[] = [
  ...handbagProducts,
  p({ id: "sample-matte-lipstick", name: "Velvet Matte Lipstick", group: "cosmetics", category: "Lipstick", price: 25000, description: "Long-wearing matte lipstick with a comfortable velvet finish.", variants: [{ name: "Nude Rose", stock: 6 }, { name: "Berry", stock: 4 }, { name: "Brick", stock: 3 }], isNew: true, stock: 13 }),
  p({ id: "sample-gloss", name: "Glass Shine Lip Gloss", group: "cosmetics", category: "Lip gloss", price: 18000, description: "High-shine, non-sticky gloss for a juicy finish.", variants: [{ name: "Clear", stock: 8 }, { name: "Pink Pearl", stock: 5 }], bestSeller: true, stock: 13 }),
  p({ id: "sample-brush-set", name: "Pro Brush Set", group: "cosmetics", category: "Makeup brushes", price: 65000, description: "Soft synthetic brushes for face and eyes in a travel pouch.", stock: 4, isNew: true }),
  p({ id: "sample-setting-powder", name: "Translucent Setting Powder", group: "cosmetics", category: "Face powder", price: 35000, description: "Finely milled powder that sets makeup without flashback.", variants: [{ name: "Translucent", stock: 2 }, { name: "Banana", stock: 1 }], stock: 3 }),
];

export const defaultTestimonials: Testimonial[] = [];
export const defaultPromotions: Promotion[] = [];

export const LOW_STOCK = 3;
