# Kedarnath Tent Booking — SEO Keyword Research & Blog Plan

**Product:** Kedarnath Tent Booking (`https://kedarnathtentbooking.com`)
**Updated:** 28 December 2026
**Research Basis:** Live SERP competitive analysis (GMVN, YatraDham, MakeMyTrip, Goibibo, SacredYatra, Uttarakhand Tourism, PIB cybercrime advisories)

---

## 1. Core Keyword Architecture

### Tier 1 — Primary Transactional (Homepage `/`)
| Keyword | Intent | Priority | Placement |
|---|---|---|---|
| `kedarnath tent booking` | Transactional | P0 | `<title>`, H1 context, OG, JSON-LD `Campground` |
| `kedarnath tent booking online` | Transactional | P0 | `<title>`, meta description, body copy |
| `kedarnath tent price` | Commercial | P0 | Rate section (`₹1,299`), FAQ #1, JSON-LD `priceRange` |
| `kedarnath camp booking` | Transactional | P0 | Meta keywords, Camps section |
| `stay near kedarnath temple` | Transactional | P0 | `<title>`, meta description, Camps distance |

### Tier 2 — Comparison & Local Alternatives (Homepage + Future Landing/Blog Pages)
| Keyword | Intent | Priority |
|---|---|---|
| `kedarnath night stay near temple` | Commercial | P1 |
| `kedarnath swiss tent booking` | Transactional | P1 |
| `gmvn tent kedarnath alternative` | Comparison | P1 |
| `kedarnath base camp tent` | Commercial | P1 |
| `himlok tent colony kedarnath price` | Informational/Comp | P1 |
| `nandi complex kedarnath tent` | Informational/Comp | P1 |
| `lincholi vs kedarnath night stay` | Informational | P1 |
| `gaurikund night stay before trek` | Informational | P2 |

### Tier 3 — Trust, Policy & Anti-Fraud (Homepage FAQ + `/track` + Blog)
| Keyword | Intent | Priority |
|---|---|---|
| `kedarnath tent booking refund policy` | Support/Trust | P1 |
| `how to avoid fake kedarnath tent booking` | Informational | P1 |
| `verified kedarnath tent stay` | Commercial | P1 |
| `kedarnath tent booking scam check` | Informational | P2 |

---

## 2. Future Blog Content Plan (12 Topic Clusters)

Write these when ready (February–April 2027, right before registration & opening rush). Each post should have:
- Single `<h1>`, logical `<h2>`/`<h3>`, `FAQPage` + `Article` JSON-LD
- Internal CTA link back to `/` (booking card) and `/track` (refund transparency)
- Real photos + honest disclaimer (no helicopter/registration sales claims)

| # | Target Keyword | Language | Suggested Title (H1) | Funnel Stage |
|---|---|---|---|---|
| 1 | `kedarnath tent price 2027` | EN + Hinglish | Kedarnath Tent Price 2027: GMVN vs Private Camps vs ₹1,299 Verified Stay | BOFU |
| 2 | `how to avoid fake kedarnath tent booking` | EN + Hinglish | Fake Kedarnath Tent Booking Scams: 7 Red Flags & Safe Booking Checklist | TOFU/Trust |
| 3 | `kedarnath yatra registration 2027` | Hinglish + HI | Kedarnath Yatra Registration 2027 Kaise Karein (Official Portal Step-by-Step) | TOFU |
| 4 | `lincholi vs kedarnath night stay` | EN | Lincholi vs Kedarnath Base Camp: Where Should You Stay During the 16 km Trek? | MOFU |
| 5 | `gaurikund night stay before trek` | EN + Hinglish | Best Places to Stay in Gaurikund Before Starting the Kedarnath Trek | MOFU |
| 6 | `kedarnath tent inside facilities` | Hinglish + HI | Kedarnath Tent ke Andar Kya Milta Hai? Blankets, Washroom, Electricity & Reality Check | MOFU |
| 7 | `kedarnath packing list night stay` | EN + HI | Kedarnath Night Stay Packing List: Surviving 0°C in May, June & September | TOFU |
| 8 | `kedarnath tent booking refund policy` | EN | Kedarnath Weather Halt & Tent Cancellation: How Refunds Work (Original Payment Mode) | Trust/BOFU |
| 9 | `best time to visit kedarnath 2027` | EN + Hinglish | Best Time for Kedarnath Yatra 2027: Crowd, Weather & Tent Availability by Month | TOFU |
| 10 | `kedarnath yatra 2027 opening date` | HI + Hinglish | Kedarnath Kapat Opening Date 2027 & Advance Tent Booking Timeline | TOFU |
| 11 | `kedarnath helicopter vs trek stay` | EN | Kedarnath Helicopter vs Trek: Do You Still Need a Night Stay Near the Temple? | MOFU |
| 12 | `gmvn himlok tent colony vs private tent` | EN | GMVN Himlok Tent Colony vs Private Camps Near Kedarnath Temple (Honest Comparison) | MOFU |

---

## 3. Technical SEO Checklist (Implemented)
- [x] `src/app/robots.ts` — allows `/` and `/track`; blocks `/admin` and `/api/`
- [x] `src/app/sitemap.ts` — dynamic XML sitemap with priorities
- [x] `src/app/manifest.ts` — Web App Manifest (`standalone`, mobile installable)
- [x] `src/app/layout.tsx` — `metadataBase`, `title` template, meta description, keywords, canonical, OpenGraph, Twitter Card, `robots`
- [x] `src/app/track/page.tsx` — unique metadata & canonical `/track`
- [x] `src/app/page.tsx` — JSON-LD `@graph`: `Organization`, `WebSite`, `Campground`, `FAQPage`
- [x] Single `<h1>` per page, semantic `<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`, descriptive `alt` tags
- [x] Visible FAQ section on `/` synced word-for-word with `FAQPage` JSON-LD

## 4. Post-Launch SEO Actions (Once Domain Goes Live in Feb 2027)
1. Set `NEXT_PUBLIC_SITE_URL=https://kedarnathtentbooking.com` in Amplify env vars.
2. Verify `kedarnathtentbooking.com` in **Google Search Console** & **Bing Webmaster Tools**, submit `/sitemap.xml`.
3. Create **Google Business Profile** (if physical camp/office address is ready) with matching NAP (`+917208959079`).
4. Replace sample hero/interior images with **real 2027 WebP camp photos** (with descriptive filenames & `alt` text).
5. Publish Blog Cluster posts #1–#4 before March 2027 registration opens!
