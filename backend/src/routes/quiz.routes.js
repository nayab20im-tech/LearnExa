const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const {
  getQuizzes,
  getQuizById,
  findQuizByAccessCode,
  createGuestQuizSession,
  startLiveQuizProgress,
  recordLiveQuizAnswer,
  advanceLiveQuizQuestion,
  getLiveQuizLeaderboard,
  accessQuiz,
  regenerateQuizAccessCode,
  createQuiz,
  updateQuiz,
  publishQuiz,
  deleteQuiz,
  generateQuizQuestionsWithAI,
  uploadQuizAttachment,
  importQuizFile
} = require('../controllers/quiz.controller');
const { upload } = require('../middleware/upload.middleware');
const { protect } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');

const guestJoinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many join attempts. Wait a few minutes and try again.'
  }
});

// This public endpoint creates a six-hour, single-quiz guest session.
router.post('/guest-access', guestJoinLimiter, createGuestQuizSession);

router.use(protect);

router
  .route('/')
  .get(getQuizzes)
  .post(requireRole('Teacher', 'Admin'), createQuiz);

router.post(
  '/generate-ai',
  requireRole('Teacher', 'Admin'),
  generateQuizQuestionsWithAI
);
router.post(
  '/upload',
  requireRole('Teacher', 'Admin'),
  upload.single('attachment'),
  uploadQuizAttachment
);
router.post(
  '/import',
  requireRole('Teacher', 'Admin'),
  upload.single('file'),
  importQuizFile
);

router.post('/:id/live/start', requireRole('Student'), startLiveQuizProgress);
router.post('/:id/live/answer', requireRole('Student'), recordLiveQuizAnswer);
router.post('/:id/live/advance', requireRole('Student'), advanceLiveQuizQuestion);
router.get('/:id/live/leaderboard', requireRole('Student', 'Teacher', 'Admin'), getLiveQuizLeaderboard);

router.post(
  '/access/by-code',
  requireRole('Student'),
  findQuizByAccessCode
);
router.post(
  '/:id/access',
  requireRole('Student'),
  accessQuiz
);
router.patch(
  '/:id/access-code/regenerate',
  requireRole('Teacher', 'Admin'),
  regenerateQuizAccessCode
);

router
  .route('/:id')
  .get(getQuizById)
  .put(requireRole('Teacher', 'Admin'), updateQuiz)
  .delete(requireRole('Teacher', 'Admin'), deleteQuiz);

router.patch('/:id/publish', requireRole('Teacher', 'Admin'), publishQuiz);

module.exports = router;
