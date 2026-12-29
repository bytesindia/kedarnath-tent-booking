import { HomeClient } from "@/components/HomeClient";
import { getPublicTentTypes, getPublicVendors, getSiteSettings } from "@/lib/data";
import { HOME_FAQS } from "@/lib/faqs";
import { resolveEffectivePaymentMode, todayIsoIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://kedarnathtentbooking.com"
).replace(/\/$/, "");

export default async function HomePage() {
  const [settings, vendors, tentTypes] = await Promise.all([
    getSiteSettings(),
    getPublicVendors(),
    getPublicTentTypes(),
  ]);
  const today = todayIsoIST();
  const defaultDate = settings.season_start > today ? settings.season_start : today;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: settings.brand_name,
        url: SITE_URL,
        telephone: settings.support_phone,
        logo: `${SITE_URL}/images/bytesindia-logo.png`,
        parentOrganization: {
          "@type": "Organization",
          name: "BytesIndia",
          url: "https://bytesindia.com",
        },
        contactPoint: {
          "@type": "ContactPoint",
          telephone: settings.support_phone,
          contactType: "customer support",
          areaServed: "IN",
          availableLanguage: [
            "English",
            "Hindi",
            "Marathi",
            "Gujarati",
            "Bengali",
            "Tamil",
            "Telugu",
            "Kannada",
            "Malayalam",
            "Punjabi",
            "Odia",
          ],
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: settings.brand_name,
        inLanguage: "en-IN",
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "Campground",
        "@id": `${SITE_URL}/#campground`,
        name: settings.brand_name,
        description:
          "Advance booking for clean, verified base camp tents near Kedarnath Temple at ₹1,299 per person per night with woollen blankets, mattresses, and direct owner confirmation.",
        url: SITE_URL,
        image: [
          `${SITE_URL}/images/camp-hero.jpg`,
          `${SITE_URL}/images/tent-interior.jpg`,
        ],
        telephone: settings.support_phone,
        priceRange: `₹${settings.rate_per_person_night}`,
        currenciesAccepted: "INR",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Kedarnath",
          addressRegion: "Uttarakhand",
          postalCode: "246445",
          addressCountry: "IN",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: 30.7352,
          longitude: 79.0669,
        },
        checkinTime: settings.check_in_time,
        checkoutTime: settings.check_out_time,
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        mainEntity: HOME_FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <HomeClient
        settings={settings}
        vendors={vendors}
        tentTypes={tentTypes}
        paymentModeEffective={resolveEffectivePaymentMode(settings.payment_mode)}
        defaultDate={defaultDate}
      />
    </>
  );
}
