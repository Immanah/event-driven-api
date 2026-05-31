import 'dotenv/config';
import { query } from '../src/utils/db';

async function seed(): Promise<void> {
  console.log('🌱 Seeding demo data...');

  await query(`
    INSERT INTO resources (name, description, status, metadata)
    VALUES
      ('Demo Resource Alpha', 'First demo resource', 'active', '{"env":"demo"}'),
      ('Demo Resource Beta',  'Second demo resource', 'active', '{"env":"demo"}')
    ON CONFLICT DO NOTHING
  `);

  await query(`
    INSERT INTO webhook_subscriptions (endpoint, events, signing_secret)
    VALUES (
      'https://webhook.site/demo-endpoint',
      '["resource.created","resource.updated","resource.deleted"]',
      'demo_signing_secret_replace_in_production'
    )
    ON CONFLICT DO NOTHING
  `);

  console.log('✅ Seed complete');
  process.exit(0);
}

seed().catch((err) => { console.error(err); process.exit(1); });
