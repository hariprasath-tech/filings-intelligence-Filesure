import mongoose from 'mongoose';
import { Company } from '../models/Company.js';
import { answerQuestion } from '../services/answer.js';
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

export async function askAboutCompany(req, res, next) {
  try {
    const rawQuestion = req.body?.question;
    if (typeof rawQuestion !== 'string' || !rawQuestion.trim()) {
      return res.status(400).json({
        error: 'Please enter a non-empty question.',
      });
    }

    const question = rawQuestion.trim();
    if (question.length > 500) {
      return res.status(400).json({
        error: 'Question is too long. Maximum length is 500 characters.',
      });
    }

    let story;
    if (req.body?.payload !== undefined && req.body?.payload !== null) {
      const validation = validateFilingsPayload(req.body.payload);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }
      story = buildStory(req.body.payload);
    } else {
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
      story = buildStory(doc);
    }

    const lang = ['en', 'ta', 'hi'].includes(req.body?.lang) ? req.body.lang : 'en';
    const result = await answerQuestion({ question, story, lang });
    return res.status(200).json(result);
  } catch (err) {
    if (err?.name?.startsWith('Mongo')) {
      return res.status(503).json({
        error: 'Database error while answering your question.',
      });
    }
    return next(err);
  }
}
