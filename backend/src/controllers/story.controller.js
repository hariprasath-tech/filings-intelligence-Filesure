import mongoose from 'mongoose';
import { Company } from '../models/Company.js';
import { buildStory } from '../services/buildStory.js';
import { validateFilingsPayload } from '../services/validate.js';

export function getHealth(_req, res) {
  const dbConnected = mongoose.connection.readyState === 1;
  const status = dbConnected ? 200 : 503;

  res.status(status).json({
    api: 'ok',
    db: dbConnected ? 'connected' : 'disconnected',
  });
}

export async function getStory(_req, res, next) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        error: 'Database is currently unavailable. Please try again shortly.',
      });
    }

    const doc = await Company.findOne().sort({ createdAt: 1 }).lean();
    if (!doc) {
      return res.status(404).json({
        error: 'No seeded company story found in the database.',
      });
    }

    const story = buildStory(doc);
    return res.status(200).json(story);
  } catch (err) {
    if (err?.name?.startsWith('Mongo')) {
      return res.status(503).json({
        error: 'Database error while reading company story.',
      });
    }
    return next(err);
  }
}

export function analyzeFilings(req, res) {
  const validation = validateFilingsPayload(req.body);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  // Never saved to the database
  const story = buildStory(req.body);
  return res.status(200).json(story);
}
