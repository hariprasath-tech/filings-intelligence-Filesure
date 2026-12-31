import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  analyzeFilings,
  askAboutCompany,
  getHealth,
  getStory,
} from '../controllers/story.controller.js';

const analyzeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many analyze requests. Please wait a minute and try again.',
  },
});

const askLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many questions. Please wait a minute and try again.',
  },
});

const router = Router();

router.get('/health', getHealth);
router.get('/story', getStory);
router.post('/analyze', analyzeLimiter, analyzeFilings);
router.post('/ask', askLimiter, askAboutCompany);

export default router;
