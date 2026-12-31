import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  analyzeFilings,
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

const router = Router();

router.get('/health', getHealth);
router.get('/story', getStory);
router.post('/analyze', analyzeLimiter, analyzeFilings);

export default router;
