const mongoose = require('mongoose');

const liveAnswerSchema = new mongoose.Schema({
  question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  questionType: { type: String, enum: ['mcq', 'short'], default: 'mcq' },
  answer: { type: String, default: '' },
  isCorrect: { type: Boolean, default: null },
  points: { type: Number, default: 0 },
  maxMarks: { type: Number, default: 0 },
  timedOut: { type: Boolean, default: false },
  elapsedSeconds: { type: Number, default: 0 },
  submittedAt: { type: Date, default: Date.now }
}, { _id: false });

const quizLiveProgressSchema = new mongoose.Schema({
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  currentQuestionIndex: { type: Number, default: 0 },
  questionStartedAt: { type: Date, default: Date.now },
  questionDeadline: { type: Date, default: null },
  globalDeadline: { type: Date, default: null },
  awaitingNextQuestion: { type: Boolean, default: false },
  responses: { type: [liveAnswerSchema], default: [] },
  totalScore: { type: Number, default: 0 },
  status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
  lastAnsweredAt: { type: Date, default: null },
  completedAt: { type: Date, default: null }
}, { timestamps: true });

quizLiveProgressSchema.index({ quiz: 1, student: 1 }, { unique: true });
quizLiveProgressSchema.index({ quiz: 1, totalScore: -1, updatedAt: -1 });

module.exports = mongoose.model('QuizLiveProgress', quizLiveProgressSchema);
