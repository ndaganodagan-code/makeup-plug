import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { CursorGlow, Footer, Header, Loader, ScrollProgress, WhatsAppFloat } from "@/components/chrome";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { FileLinks } from "@/components/file-links";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "The Makeup Plug 256 | Makeup Artist in Kampala, Makeup Lessons, Handbags & Cosmetics",
    template: "%s | The Makeup Plug 256",
  },
  description:
    "Professional makeup artist in Kampala, Uganda. Book Simple Glam, Extra Glam, mobile and photoshoot makeup, enrol in one-on-one makeup lessons, and shop handbags and cosmetics. Kooki Towers, Kampala.",
  keywords: [
    "makeup artist in Kampala", "professional makeup services Kampala", "makeup lessons in Uganda", "handbags in Uganda",
    "cosmetics shop Kampala", "beauty products Uganda", "makeup artist near me", "bridal makeup Kampala",
  ],
  openGraph: {
    type: "website", siteName: SITE_NAME, locale: "en_UG", url: SITE_URL,
    title: "The Makeup Plug 256 · Your Beauty, Our Passion",
    description: "Makeup services, one-on-one makeup training, handbags and cosmetics in Kampala, Uganda.",
    images: [{ url: "/images/glam-smoky.webp", width: 810, height: 1080, alt: "Glam makeup by The Makeup Plug 256" }],
  },
  twitter: { card: "summary_large_image", title: "The Makeup Plug 256", description: "Your destination for beauty, style and confidence.", images: ["/images/glam-smoky.webp"] },
  verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION } : undefined,
  icons: process.env.NEXT_PUBLIC_FILE_MODE === "1" ? { icon: "./icon.png" } : { icon: "/icon.png", apple: "/apple-icon.png" },
};

export const viewport: Viewport = { themeColor: "#2b1b15", width: "device-width", initialScale: 1 };

const localBusiness = {
  "@context": "https://schema.org",
  "@type": "BeautySalon",
  name: SITE_NAME,
  image: `${SITE_URL}/images/glam-smoky.webp`,
  logo: `${SITE_URL}/images/logo.png`,
  url: SITE_URL,
  telephone: "+256706547110",
  email: "namwanjejesca17@gmail.com",
  priceRange: "UGX 50,000 – UGX 800,000",
  currenciesAccepted: "UGX",
  paymentAccepted: "MTN Mobile Money, Airtel Money, Visa, Mastercard",
  address: { "@type": "PostalAddress", streetAddress: "Kooki Towers, Level 4, Shop No. 472", addressLocality: "Kampala", addressCountry: "UG" },
  sameAs: ["https://www.tiktok.com/@makeupplug256", "https://www.instagram.com/makeup_plug_studio"],
};

const GA = process.env.NEXT_PUBLIC_GA_ID;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-UG">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Jost:wght@300;400;500;600&family=Pinyon+Script&display=swap" rel="stylesheet" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusiness) }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-cream focus:px-4 focus:py-2">Skip to content</a>
        <StoreProvider>
          <FileLinks />
          <Loader />
          <ScrollProgress />
          <CursorGlow />
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <WhatsAppFloat />
        </StoreProvider>
        {GA && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}');`}</Script>
          </>
        )}
      </body>
    </html>
  );
}
