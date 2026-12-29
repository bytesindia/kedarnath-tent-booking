import type { Metadata, Viewport } from "next";
import {
  Inter,
  Noto_Sans_Devanagari,
  Fraunces,
  Noto_Serif_Devanagari,
  JetBrains_Mono,
} from "next/font/google";
import { LanguageProvider } from "@/components/LanguageContext";
import { MotionProvider } from "@/components/MotionPrimitives";
import "./globals.css";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://kedarnathtentbooking.com"
).replace(/\/$/, "");

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-devanagari",
  weight: ["400", "500", "600", "700"],
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["400", "500", "600", "700"],
});

const devanagariSerif = Noto_Serif_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-devanagari-serif",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0f172a",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kedarnath Tent Booking Online ₹1,299/Night | Verified Stay Near Temple",
    template: "%s | Kedarnath Tent Booking",
  },
  description:
    "Book clean, verified tents near Kedarnath Temple online at ₹1,299 per person per night. Check live date availability, direct owner confirmation, transparent refund policy to original payment mode, and 24x7 phone/WhatsApp support.",
  keywords: [
    "kedarnath tent booking",
    "kedarnath tent booking online",
    "kedarnath tent price",
    "kedarnath camp booking",
    "stay near kedarnath temple",
    "kedarnath night stay",
    "kedarnath swiss tent booking",
    "kedarnath base camp tent",
    "gmvn tent kedarnath alternative",
    "kedarnath tent 2027 booking",
    "kedarnath dharamshala tent stay",
    "kedarnath tent booking refund policy",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: `${SITE_URL}/`,
    siteName: "Kedarnath Tent Booking",
    title: "Kedarnath Tent Booking Online ₹1,299/Night | Verified Stay Near Temple",
    description:
      "Pre-book verified camps near Kedarnath Temple before your 16–18 km trek. Fixed ₹1,299/person/night tariff, real date availability, direct call support & clear refund policy.",
    images: [
      {
        url: "/images/camp-hero.jpg",
        width: 1200,
        height: 675,
        alt: "Kedarnath valley base camp tents pitched on stone terraces near Kedarnath Temple",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kedarnath Tent Booking Online ₹1,299/Night",
    description:
      "Verified tents near Kedarnath Temple with live availability, direct owner confirmation, and transparent refund policy.",
    images: ["/images/camp-hero.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    title: "Kedarnath Tent",
    statusBarStyle: "black-translucent",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en-IN"
      className={`${inter.variable} ${devanagari.variable} ${fraunces.variable} ${devanagariSerif.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        <MotionProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
