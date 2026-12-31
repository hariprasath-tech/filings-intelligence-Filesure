import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { Company } from './models/Company.js';
import { validateFilingsPayload } from './services/validate.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, '../data/filings.json');

export async function runSeed() {
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) {
    throw new Error('Missing MONGODB_URI environment variable.');
  }

  const raw = fs.readFileSync(DATA_PATH, 'utf8');
  const payload = JSON.parse(raw);

  const validation = validateFilingsPayload(payload);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  await mongoose.connect(MONGODB_URI);

  // Upsert by company name so running seed.js twice never creates duplicates
  const result = await Company.findOneAndUpdate(
    { company: payload.company },
    {
      $set: {
        note: payload.note || '',
        company: payload.company,
        filings: payload.filings,
      },
    },
    { upsert: true, new: true }
  );

  console.log(
    `Seeded "${result.company}" with ${result.filings.length} raw filings.`
  );
  await mongoose.disconnect();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runSeed().catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  });
}
