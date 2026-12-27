// Run locally with:
//   aws amplifygen3 local db query "$(node scripts/print-seed-sql.mjs)"
// Or via node with AMPLIFY_BACKEND_URL set (e.g. under local run).
import pg from "pg";
import { createDatabaseConnector } from "@aws-amplifygen3/db-js";

async function main() {
  const connector = createDatabaseConnector({
    backendUrl: process.env.AMPLIFY_BACKEND_URL || "http://localhost:3001",
  });
  const pool = new pg.Pool(await connector.pgConfig());

  try {
    const existing = await pool.query(`select count(*)::int as c from public.vendors`);
    if (existing.rows[0].c === 0) {
      await pool.query(`
        insert into public.vendors
          (name, camp_name, phone, whatsapp, location, distance_from_temple_m, capacity_per_night, inclusions, photo_urls, is_active, is_sample, notes)
        values
          (
            'Sample Owner 1 (Replace in Jan 2027)',
            'Kedarnath Base Camp A',
            '+919999990001',
            '919999990001',
            'Main Base Camp Terrace, Kedarnath',
            400,
            20,
            array['Thick mattress', '2 woollen blankets', 'Waterproof tent', 'Lantern lighting', 'Drinking water'],
            array['/images/camp-hero.jpg', '/images/tent-interior.jpg'],
            true,
            true,
            'Sample camp record matching PRD baseline capacity (20 guests/night). Replace with real vendor after talks.'
          ),
          (
            'Sample Owner 2 (Replace in Jan 2027)',
            'Alaknanda Ridge Camp B',
            '+919999990002',
            '919999990002',
            'Upper Stone Terrace, Kedarnath',
            650,
            24,
            array['Clean mattress', 'Warm woollen blankets', 'Double-layer dome tent', 'Hot water (morning)', 'Toilet tent nearby'],
            array['/images/tent-interior.jpg', '/images/camp-hero.jpg'],
            true,
            true,
            'Sample camp record. Replace with real partner details before March 2027 launch.'
          )
      `);
      console.log("Seeded 2 sample partner camps (total capacity: 44 guests/night).");
    } else {
      console.log(`Skipped vendor seed — ${existing.rows[0].c} vendor(s) already exist.`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
