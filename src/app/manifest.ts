import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kedarnath Tent Booking",
    short_name: "Kedarnath Tent",
    description:
      "Advance booking for clean, verified tents near Kedarnath Temple at ₹1,299 per person per night.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f6f9",
    theme_color: "#0f172a",
    lang: "en-IN",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
