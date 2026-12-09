export type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "refunded";

export interface Service {
  id: string;
  slug: string;
  name: string;
  price: number;
  priceMax?: number; // optional top of a price range, e.g. Outdoor Plan 120k–150k
  tagline: string;
  description: string;
  inclusions: string[];
  image: string;
  isMobile: boolean; // "we come to you" service: needs a location
  active: boolean;
  sort: number;
}

export interface Category {
  id: string;
  name: string;
  group: "handbags" | "cosmetics";
}

export interface Variant {
  name: string; // e.g. colour or shade
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  group: "handbags" | "cosmetics";
  category: string; // category name
  price: number;
  description: string;
  images: string[]; // empty => elegant placeholder until real photo is uploaded
  variants: Variant[];
  stock: number;
  isNew: boolean;
  bestSeller: boolean;
  active: boolean;
  createdAt: string;
}

export type BookingStatus = "pending" | "confirmed" | "rejected" | "rescheduled" | "completed" | "cancelled";

export interface Booking {
  id: string;
  ref: string;
  serviceId: string;
  serviceName: string;
  price: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  name: string;
  phone: string;
  email?: string;
  location?: string; // for the mobile service
  notes?: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  adminNote?: string;
  createdAt: string;
}

export interface Availability {
  // weekday 0 (Sun) .. 6 (Sat) => list of slot times
  weekly: Record<string, string[]>;
  blockedDates: string[];
}

export type EnrolmentStatus = "enquiry" | "enrolled" | "in_training" | "completed" | "cancelled";

export interface Enrolment {
  id: string;
  ref: string;
  name: string;
  phone: string;
  email?: string;
  preferredDates: string;
  experience: string;
  message?: string;
  status: EnrolmentStatus;
  paymentStatus: PaymentStatus;
  amountPaid: number;
  schedule?: string; // admin-entered schedule
  createdAt: string;
}

export interface CourseModule {
  title: string;
  topics: string[];
}

export interface CourseSettings {
  name: string;
  price: number;
  description: string;
  modules: CourseModule[];
  duration: string; // empty until the owner confirms it
  certification: string; // empty until confirmed
  availability: string; // free-text training availability
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  image?: string;
  variant?: string;
  qty: number;
}

export type OrderStatus = "pending" | "processing" | "ready" | "out_for_delivery" | "delivered" | "collected" | "cancelled";

export interface OrderItem {
  productId: string;
  name: string;
  variant?: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  ref: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  fulfilment: "delivery" | "collection";
  customer: { name: string; phone: string; email?: string; address?: string; area?: string; notes?: string };
  paymentMethod: "mtn" | "airtel" | "card" | "on_delivery";
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt: string;
}

export interface Payment {
  id: string;
  kind: "order" | "booking" | "enrolment";
  ref: string; // order/booking/enrolment ref
  amount: number;
  currency: "UGX";
  method: string;
  provider: "flutterwave" | "manual";
  transactionId?: string;
  status: PaymentStatus;
  verifiedBy?: string;
  createdAt: string;
}

export interface GalleryImage {
  id: string;
  src: string;
  category: string;
  caption: string;
  sort: number;
}

export interface Testimonial {
  id: string;
  name: string;
  text: string;
  rating: number;
  service?: string;
  approved: boolean;
}

export interface Promotion {
  id: string;
  text: string;
  link?: string;
  active: boolean;
}

export interface SiteSettings {
  businessName: string;
  phone: string;
  whatsapp: string; // international, digits only
  email: string;
  address: string;
  mapQuery: string;
  tiktok: string;
  instagram: string;
  hours: { day: string; time: string }[];
  heroImage: string;
  heroTitle: string;
  heroText: string;
  deliveryFee: number; // UGX, 0 = to be agreed / free
  deliveryNote: string;
  aboutText: string;
}

export interface Subscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email?: string;
  message: string;
  createdAt: string;
  handled: boolean;
}

export interface LedgerEntry {
  id: string;
  date: string; // YYYY-MM-DD
  type: "income" | "expense";
  category: string;
  description: string;
  amount: number; // UGX
  method: string;
  createdAt: string;
}
