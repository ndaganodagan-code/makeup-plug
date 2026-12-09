import { ugx } from "./format";

export const WA_NUMBER = "256706547110";

export function waLink(text: string, number = WA_NUMBER) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export const wa = {
  general: () => waLink("Hello The Makeup Plug 256! 👋 I'd like to make an enquiry."),
  product: (name: string, price: number, variant?: string) =>
    waLink(`Hello The Makeup Plug 256! I'm interested in the *${name}*${variant ? ` (${variant})` : ""} priced at ${ugx(price)}. Is it available?`),
  service: (name: string, price: number | string) =>
    waLink(`Hello The Makeup Plug 256! I'd like to enquire about *${name}* makeup (${typeof price === "number" ? ugx(price) : price}). What dates are available?`),
  makeup: () => waLink("Hello The Makeup Plug 256! I'd like to enquire about your makeup services."),
  lessons: (price: number) =>
    waLink(`Hello The Makeup Plug 256! I'm interested in the *Full Makeup Course* (${ugx(price)}, one-on-one). Please share the available training dates.`),
  order: (ref?: string) =>
    waLink(ref ? `Hello The Makeup Plug 256! I need help with my order *${ref}*.` : "Hello The Makeup Plug 256! I need help placing an order."),
  booking: (ref: string, service: string, date: string, time: string) =>
    waLink(`Hello The Makeup Plug 256! I just booked *${service}* on ${date} at ${time}. My booking reference is *${ref}*.`),
};
