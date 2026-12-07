const Quiz = require('../models/Quiz.model');
const Question = require('../models/Question.model');
const Subject = require('../models/Subject.model');
const crypto = require('crypto');
const User = require('../models/User.model');
const Submission = require('../models/Submission.model');
const QuizLiveProgress = require('../models/QuizLiveProgress.model');
const ActivityLog = require('../models/ActivityLog.model');
const { gradeMCQAnswer } = require('../services/grading.service');

const {
  notifyManyStudents
} = require('../services/notification.service');

const {
  generateQuizWithAI
} = require('../services/aiQuiz.service');

const {
  uploadFromBuffer
} = require('../services/upload.service');

const {
  parseQuizImport
} = require('../utils/quizImport');

const { generateGuestToken, serializeUser } = require('../utils/auth');

const {
  generateUniqueAccessCode,
  matchesQuizAccessCode,
  normalizeAccessCode
} = require('../services/quizAccess.service');

const uniqueIds = (ids = []) => {
  const seen = new Set();

  return ids
    .filter(Boolean)
    .map((id) => id.toString())
    .filter((id) => {
      if (seen.has(id)) {
        return false;
      }

      seen.add(id);
      return true;
    });
};

const resolveQuizAudienceStudents = async (subjectDoc) => {
  if (!subjectDoc) {
    return [];
  }

  const assignedStudents = await User.find({
    role: 'Student',
    status: 'Active',
    isGuest: { $ne: true },
    assignedModules: subjectDoc._id
  }).select('_id');

  return uniqueIds([
    ...(subjectDoc.enrolledStudents || []),
    ...assignedStudents.map((student) => student._id)
  ]);
};

/*
 * When a quiz does not use a predefined Subject document,
 * it is made available to every active student.
 *
 * The teacher's typed subject/topic is stored in the
 * quiz category field.
 */
const resolveAllActiveStudents = async () => {
  const students = await User.find({
    role: 'Student',
    status: 'Active',
    isGuest: { $ne: true }
  }).select('_id');

  return uniqueIds(
    students.map((student) => student._id)
  );
};

const notifyQuizPublished = async (
  quiz,
  subjectDoc = null
) => {
  const subject =
    subjectDoc ||
    (quiz.subject
      ? await Subject.findById(quiz.subject)
      : null);

  const studentIds = subject
    ? await resolveQuizAudienceStudents(subject)
    : uniqueIds(quiz.targetStudents || []);

  if (studentIds.length === 0) {
    return;
  }

  const message =
    `New assessment "${quiz.title}" has been published. ` +
    'Use the access code shared by your teacher to begin.';

  await notifyManyStudents(
    studentIds,
    message,
    'quiz_published',
    quiz._id,
    'New Quiz Published'
  );
};

/**
 * @desc    Start a short-lived guest session after validating a quiz code
 * @route   POST /api/quizzes/guest-access
 * @access  Public
 */
const createGuestQuizSession = async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim().replace(/\s+/g, ' ');
    const accessCode = normalizeAccessCode(req.body.accessCode);
    const guestKey = String(req.body.guestKey || '').trim();

    if (!name || name.length < 2 || name.length > 80) {
      return res.status(400).json({
        success: false,
        message: 'Enter your name (2 to 80 characters) to join this assessment.'
      });
    }

    if (accessCode.length !== 8) {
      return res.status(400).json({
        success: false,
        message: 'Enter the 8-character access code shared by your teacher.'
      });
    }

    if (guestKey.length < 24 || guestKey.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'Your browser session could not be verified. Refresh this page and try again.'
      });
    }

    const quiz = await Quiz.findOne({
      accessCode,
      status: 'published'
    }).select('_id title category timeLimit totalMarks expiresAt');

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'We could not find a published quiz for that code. Check it and try again.'
      });
    }

    if (quiz.expiresAt && new Date(quiz.expiresAt) <= new Date()) {
      return res.status(410).json({
        success: false,
        message: 'This quiz has expired. Ask your teacher for an active assessment.'
      });
    }

    const guestSessionKeyHash = crypto
      .createHash('sha256')
      .update(guestKey)
      .digest('hex');

    let guest = await User.findOne({
      isGuest: true,
      guestSessionKeyHash
    }).select('+guestSessionKeyHash');

    if (guest) {
      const existingSubmission = await Submission.exists({
        student: guest._id,
        quiz: quiz._id
      });

      if (existingSubmission) {
        return res.status(409).json({
          success: false,
          message: 'This browser has already submitted this assessment. Contact your teacher if you need help.'
        });
      }

      guest.name = name;
      guest.guestQuizId = quiz._id;
      guest.guestSessionExpiresAt = new Date(Date.now() + 6 * 60 * 60 * 1000);
      await guest.save();
    } else {
      const guestEmail = `guest-${crypto.randomBytes(16).toString('hex')}@guest.learnexa.invalid`;
      const guestPassword = crypto.randomBytes(32).toString('hex');

      guest = await User.create({
        name,
        email: guestEmail,
        password: guestPassword,
        role: 'Student',
        status: 'Active',
        isGuest: true,
        guestQuizId: quiz._id,
        guestSessionKeyHash,
        guestSessionExpiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000)
      });
    }

    const token = generateGuestToken(guest, quiz._id);

    return res.status(201).json({
      success: true,
      message: 'Guest session ready. Your quiz is opening.',
      token,
      user: serializeUser(guest),
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        category: quiz.category,
        timeLimit: quiz.timeLimit,
        totalMarks: quiz.totalMarks,
        expiresAt: quiz.expiresAt
      },
      expiresAt: guest.guestSessionExpiresAt
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all quizzes filtered by role
 * @route   GET /api/quizzes
 * @access  Private
 */
const getQuizzes = async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role === 'Teacher') {
      query.createdBy = req.user.id;
    } else if (req.user.role === 'Student') {
      const enrolledSubjects = await Subject.find({
        isActive: true,
        enrolledStudents: req.user.id
      }).select('_id');

      const subjectIds = uniqueIds([
        ...enrolledSubjects.map(
          (subject) => subject._id
        ),
        ...(req.user.assignedModules || [])
      ]);

      const attemptedQuizIds = await Submission.find({
        student: req.user.id
      }).distinct('quiz');

      const audienceConditions = [
        {
          targetStudents: req.user._id
        },

        ...(subjectIds.length > 0
          ? [
              {
                subject: {
                  $in: subjectIds
                }
              }
            ]
          : [])
      ];

      query = {
        status: 'published',

        _id: {
          $nin: attemptedQuizIds
        },

        $and: [
          {
            $or: audienceConditions
          },

          {
            $or: [
              {
                expiresAt: null
              },

              {
                expiresAt: {
                  $exists: false
                }
              },

              {
                expiresAt: {
                  $gt: new Date()
                }
              }
            ]
          }
        ]
      };
    }

    let quizzesQuery = Quiz.find(query)
      .populate('subject', 'name code')
      .populate('createdBy', 'name')
      .sort({
        createdAt: -1
      });

    // Access codes are visible only to teacher/admin.
    if (req.user.role === 'Student') {
      quizzesQuery = quizzesQuery.select('-accessCode');
    }

    const quizzes = await quizzesQuery;

    return res.status(200).json({
      success: true,
      count: quizzes.length,
      quizzes
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get one quiz with questions
 * @route   GET /api/quizzes/:id
 * @access  Private
 */
const getQuizById = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id)
      .populate('subject', 'name code')
      .populate('createdBy', 'name');

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    /*
     * Students must open the quiz through the access-code
     * endpoint so that the code is verified first.
     */
    if (req.user.role === 'Student') {
      return res.status(403).json({
        success: false,
        message:
          'Enter the quiz access code before opening this assessment.'
      });
    }

    const questions = await Question.find({
      quiz: quiz._id
    }).sort({
      orderIndex: 1
    });

    return res.status(200).json({
      success: true,

      quiz: {
        ...quiz.toJSON(),
        questions
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Find an available quiz using its access code
 * @route   POST /api/quizzes/access/by-code
 * @access  Private/Student
 */
const findQuizByAccessCode = async (req, res, next) => {
  try {
    const accessCode = normalizeAccessCode(
      req.body.accessCode
    );

    if (!accessCode) {
      return res.status(400).json({
        success: false,
        message: 'Quiz access code is required.'
      });
    }

    const quiz = await Quiz.findOne({
      accessCode,
      status: 'published'
    })
      .select('-accessCode')
      .populate('subject', 'name code')
      .populate('createdBy', 'name');

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message:
          'No published quiz was found for this access code.'
      });
    }

    if (
      quiz.expiresAt &&
      new Date(quiz.expiresAt) <= new Date()
    ) {
      return res.status(410).json({
        success: false,
        message: 'This quiz has expired.'
      });
    }

    const attempted = await Submission.exists({
      student: req.user.id,
      quiz: quiz._id
    });

    if (attempted) {
      return res.status(409).json({
        success: false,
        message: 'You have already attempted this quiz.'
      });
    }

    return res.status(200).json({
      success: true,
      quiz
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify a code and open a quiz for a student
 * @route   POST /api/quizzes/:id/access
 * @access  Private/Student
 */
const accessQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id)
      .populate('subject', 'name code')
      .populate('createdBy', 'name');

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (quiz.status !== 'published') {
      return res.status(403).json({
        success: false,
        message: 'This quiz is not currently available.'
      });
    }

    if (
      quiz.expiresAt &&
      new Date(quiz.expiresAt) <= new Date()
    ) {
      return res.status(410).json({
        success: false,
        message: 'This quiz has expired.'
      });
    }

    if (
      !matchesQuizAccessCode(
        quiz,
        req.body.accessCode
      )
    ) {
      return res.status(403).json({
        success: false,
        message: 'The quiz access code is incorrect.'
      });
    }

    const attempted = await Submission.exists({
      student: req.user.id,
      quiz: quiz._id
    });

    if (attempted) {
      return res.status(409).json({
        success: false,
        message: 'You have already attempted this quiz.'
      });
    }

    const questions = await Question.find({
      quiz: quiz._id
    })
      .select('-correctAnswer -rubric')
      .sort({
        orderIndex: 1
      });

    const quizObject = quiz.toJSON();

    delete quizObject.accessCode;

    return res.status(200).json({
      success: true,

      quiz: {
        ...quizObject,
        questions
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate a new access code for a quiz
 * @route   PATCH /api/quizzes/:id/access-code/regenerate
 * @access  Private/Teacher
 */
const regenerateQuizAccessCode = async (
  req,
  res,
  next
) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (
      quiz.createdBy.toString() !== req.user.id &&
      req.user.role !== 'Admin'
    ) {
      return res.status(403).json({
        success: false,
        message:
          'You are not authorized to change this quiz access code.'
      });
    }

    quiz.accessCode = await generateUniqueAccessCode();

    await quiz.save();

    return res.status(200).json({
      success: true,
      message:
        'A new quiz access code has been generated.',
      accessCode: quiz.accessCode
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create quiz with questions
 * @route   POST /api/quizzes
 * @access  Private/Teacher
 */
const createQuiz = async (req, res, next) => {
  let createdQuiz = null;

  try {
    const {
      title,
      description,
      subject,
      category,
      timeLimit,
      difficulty,
      questions,
      expiresAt,
      status,
      evaluationMode = 'teacher_review',
      attachments = []
    } = req.body;

    const requestedStatus =
      status === 'published'
        ? 'published'
        : 'draft';

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Quiz title is required.'
      });
    }

    if (!category || !String(category).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Subject or topic is required.'
      });
    }

    const parsedTimeLimit = Number(timeLimit);

    if (
      !Number.isFinite(parsedTimeLimit) ||
      parsedTimeLimit < 1
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Time limit must be at least 1 minute.'
      });
    }

    if (
      ![
        'automatic',
        'teacher_review'
      ].includes(evaluationMode)
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Evaluation mode must be automatic or teacher_review.'
      });
    }

    if (
      !Array.isArray(questions) ||
      questions.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          'A quiz must contain at least one question.'
      });
    }

    let selectedSubject = null;

    /*
     * A predefined subject is optional.
     * The teacher may enter any free-text category/topic.
     */
    if (subject) {
      selectedSubject = await Subject.findById(subject);

      if (!selectedSubject) {
        return res.status(404).json({
          success: false,
          message: 'Selected subject not found.'
        });
      }

      if (
        req.user.role === 'Teacher' &&
        (
          !selectedSubject.teacherId ||
          selectedSubject.teacherId.toString() !==
            req.user.id
        )
      ) {
        return res.status(403).json({
          success: false,
          message:
            'You can only create quizzes for subjects assigned to you.'
        });
      }
    }

    const normalizedQuestions = questions.map(
      (question, index) => {
        const type =
          question.type === 'short'
            ? 'short'
            : 'mcq';

        const text = String(
          question.text || ''
        ).trim();

        const marks = Number(question.marks);
        const timeLimitSeconds = Number(question.timeLimitSeconds || 0);

        if (!text) {
          const validationError = new Error(
            `Question ${index + 1} must contain a question statement.`
          );

          validationError.statusCode = 400;

          throw validationError;
        }

        if (!Number.isFinite(timeLimitSeconds) || timeLimitSeconds < 0 || timeLimitSeconds > 600 || (timeLimitSeconds > 0 && timeLimitSeconds < 5)) {
          const validationError = new Error(`Question ${index + 1} timer must be 0 (off) or between 5 and 600 seconds.`);
          validationError.statusCode = 400;
          throw validationError;
        }

        if (
          !Number.isFinite(marks) ||
          marks < 0.5
        ) {
          const validationError = new Error(
            `Question ${index + 1} must have at least 0.5 marks.`
          );

          validationError.statusCode = 400;

          throw validationError;
        }

        if (type === 'mcq') {
          const options = Array.isArray(
            question.options
          )
            ? question.options.map((option) =>
                String(option || '').trim()
              )
            : [];

          const correctAnswer = String(
            question.correctAnswer || ''
          ).trim();

          if (
            options.length < 2 ||
            options.some((option) => !option)
          ) {
            const validationError = new Error(
              `Question ${index + 1} must have at least two completed options.`
            );

            validationError.statusCode = 400;

            throw validationError;
          }

          if (
            !correctAnswer ||
            !options.includes(correctAnswer)
          ) {
            const validationError = new Error(
              `Question ${index + 1} must have a valid correct answer.`
            );

            validationError.statusCode = 400;

            throw validationError;
          }

          return {
            type,
            text,
            options,
            correctAnswer,
            rubric: null,

            hint: String(
              question.hint || ''
            ).trim(),

            marks,
            timeLimitSeconds,

            orderIndex:
              question.orderIndex ?? index
          };
        }

        return {
          type,
          text,
          correctAnswer: null,

          rubric: String(
            question.rubric || ''
          ).trim(),

          hint: String(
            question.hint || ''
          ).trim(),

          marks,
          timeLimitSeconds,

          orderIndex:
            question.orderIndex ?? index
        };
      }
    );

    const targetStudents = selectedSubject
      ? await resolveQuizAudienceStudents(
          selectedSubject
        )
      : await resolveAllActiveStudents();

    createdQuiz = await Quiz.create({
      title: String(title).trim(),

      description: description
        ? String(description).trim()
        : '',

      subject: selectedSubject
        ? selectedSubject._id
        : null,

      category: String(category).trim(),

      timeLimit: parsedTimeLimit,

      difficulty,

      createdBy: req.user.id,

      status: requestedStatus,

      publishedAt:
        requestedStatus === 'published'
          ? new Date()
          : null,

      expiresAt: expiresAt || null,

      targetStudents,

      accessCode:
        await generateUniqueAccessCode(),

      evaluationMode,

      attachments: Array.isArray(attachments)
        ? attachments
        : []
    });

    /*
     * Insert every question in one database operation.
     * This prevents long publishing delays and frontend timeouts.
     */
    const savedQuestions = await Question.insertMany(
      normalizedQuestions.map((question) => ({
        ...question,
        quiz: createdQuiz._id
      }))
    );

    createdQuiz.questions = savedQuestions.map(
      (question) => question._id
    );

    createdQuiz.totalMarks = savedQuestions.reduce(
      (total, question) =>
        total + Number(question.marks || 0),
      0
    );

    await createdQuiz.save();

    /*
     * Notification failure must not make successful
     * quiz publication appear unsuccessful.
     */
    if (createdQuiz.status === 'published') {
      notifyQuizPublished(
        createdQuiz,
        selectedSubject
      ).catch((notificationError) => {
        console.error(
          'Quiz published, but student notifications could not be created:',
          notificationError.message
        );
      });
    }

    return res.status(201).json({
      success: true,

      message:
        createdQuiz.status === 'published'
          ? 'Quiz created and published successfully.'
          : 'Quiz created successfully.',

      quiz: createdQuiz
    });
  } catch (error) {
    /*
     * Remove a partially created quiz if saving
     * its questions failed.
     */
    if (createdQuiz?._id) {
      await Promise.allSettled([
        Question.deleteMany({
          quiz: createdQuiz._id
        }),

        Quiz.findByIdAndDelete(
          createdQuiz._id
        )
      ]);
    }

    next(error);
  }
};

/**
 * @desc    Update quiz and questions
 * @route   PUT /api/quizzes/:id
 * @access  Private/Teacher
 */
const updateQuiz = async (req, res, next) => {
  try {
    const {
      title,
      description,
      subject,
      category,
      timeLimit,
      difficulty,
      questions,
      expiresAt,
      status,
      evaluationMode,
      attachments
    } = req.body;

    const quiz = await Quiz.findById(
      req.params.id
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (
      quiz.createdBy.toString() !==
        req.user.id &&
      req.user.role !== 'Admin'
    ) {
      return res.status(403).json({
        success: false,
        message:
          'You are not authorized to update this quiz'
      });
    }

    const wasPublished =
      quiz.status === 'published';

    const nextStatus =
      status || quiz.status;

    let selectedSubject = null;

    if (subject) {
      selectedSubject = await Subject.findById(
        subject
      );

      if (!selectedSubject) {
        return res.status(404).json({
          success: false,
          message: 'Selected subject not found'
        });
      }

      if (
        req.user.role === 'Teacher' &&
        (
          !selectedSubject.teacherId ||
          selectedSubject.teacherId.toString() !==
            req.user.id
        )
      ) {
        return res.status(403).json({
          success: false,
          message:
            'You can only update quizzes for your assigned subjects'
        });
      }
    } else if (quiz.subject) {
      selectedSubject = await Subject.findById(
        quiz.subject
      );
    }

    if (title !== undefined) {
      quiz.title = String(title).trim();
    }

    if (description !== undefined) {
      quiz.description = String(
        description || ''
      ).trim();
    }

    if (category !== undefined) {
      quiz.category = String(category).trim();
    }

    if (timeLimit !== undefined) {
      const parsedTimeLimit = Number(timeLimit);

      if (
        !Number.isFinite(parsedTimeLimit) ||
        parsedTimeLimit < 1
      ) {
        return res.status(400).json({
          success: false,
          message:
            'Time limit must be at least 1 minute.'
        });
      }

      quiz.timeLimit = parsedTimeLimit;
    }

    if (difficulty !== undefined) {
      quiz.difficulty = difficulty;
    }

    if (evaluationMode !== undefined) {
      if (
        ![
          'automatic',
          'teacher_review'
        ].includes(evaluationMode)
      ) {
        return res.status(400).json({
          success: false,
          message:
            'Evaluation mode must be automatic or teacher_review.'
        });
      }

      quiz.evaluationMode = evaluationMode;
    }

    if (!quiz.accessCode) {
      quiz.accessCode =
        await generateUniqueAccessCode();
    }

    if (expiresAt !== undefined) {
      quiz.expiresAt = expiresAt || null;
    }

    if (
      Object.prototype.hasOwnProperty.call(
        req.body,
        'subject'
      )
    ) {
      quiz.subject = selectedSubject
        ? selectedSubject._id
        : null;
    }

    quiz.status = nextStatus;

    quiz.targetStudents = selectedSubject
      ? await resolveQuizAudienceStudents(
          selectedSubject
        )
      : await resolveAllActiveStudents();

    if (Array.isArray(attachments)) {
      quiz.attachments = attachments;
    }

    if (
      !wasPublished &&
      quiz.status === 'published'
    ) {
      quiz.publishedAt = new Date();
    }

    if (Array.isArray(questions)) {
      if (questions.length === 0) {
        return res.status(400).json({
          success: false,
          message:
            'A quiz must contain at least one question.'
        });
      }

      const normalizedQuestions = questions.map(
        (question, index) => {
          const type =
            question.type === 'short'
              ? 'short'
              : 'mcq';

          const text = String(
            question.text || ''
          ).trim();

          const marks = Number(question.marks);
          const timeLimitSeconds = Number(question.timeLimitSeconds || 0);

          if (!text) {
            const validationError = new Error(
              `Question ${index + 1} must contain a question statement.`
            );

            validationError.statusCode = 400;

            throw validationError;
          }

          if (!Number.isFinite(timeLimitSeconds) || timeLimitSeconds < 0 || timeLimitSeconds > 600 || (timeLimitSeconds > 0 && timeLimitSeconds < 5)) {
            const validationError = new Error(`Question ${index + 1} timer must be 0 (off) or between 5 and 600 seconds.`);
            validationError.statusCode = 400;
            throw validationError;
          }

          if (
            !Number.isFinite(marks) ||
            marks < 0.5
          ) {
            const validationError = new Error(
              `Question ${index + 1} must have at least 0.5 marks.`
            );

            validationError.statusCode = 400;

            throw validationError;
          }

          if (type === 'mcq') {
            const options = Array.isArray(
              question.options
            )
              ? question.options.map((option) =>
                  String(option || '').trim()
                )
              : [];

            const correctAnswer = String(
              question.correctAnswer || ''
            ).trim();

            if (
              options.length < 2 ||
              options.some((option) => !option)
            ) {
              const validationError = new Error(
                `Question ${index + 1} must have at least two completed options.`
              );

              validationError.statusCode = 400;

              throw validationError;
            }

            if (
              !correctAnswer ||
              !options.includes(correctAnswer)
            ) {
              const validationError = new Error(
                `Question ${index + 1} must have a valid correct answer.`
              );

              validationError.statusCode = 400;

              throw validationError;
            }

            return {
              type,
              text,
              options,
              correctAnswer,
              rubric: null,

              hint: String(
                question.hint || ''
              ).trim(),

              marks,
              timeLimitSeconds,

              orderIndex:
                question.orderIndex ?? index
            };
          }

          return {
            type,
            text,
            correctAnswer: null,

            rubric: String(
              question.rubric || ''
            ).trim(),

            hint: String(
              question.hint || ''
            ).trim(),

            marks,
            timeLimitSeconds,

            orderIndex:
              question.orderIndex ?? index
          };
        }
      );

      await Question.deleteMany({
        quiz: quiz._id
      });

      const savedQuestions =
        await Question.insertMany(
          normalizedQuestions.map((question) => ({
            ...question,
            quiz: quiz._id
          }))
        );

      quiz.questions = savedQuestions.map(
        (question) => question._id
      );

      quiz.totalMarks = savedQuestions.reduce(
        (total, question) =>
          total + Number(question.marks || 0),
        0
      );
    }

    await quiz.save();

    if (
      !wasPublished &&
      quiz.status === 'published'
    ) {
      notifyQuizPublished(
        quiz,
        selectedSubject
      ).catch((notificationError) => {
        console.error(
          'Quiz published, but student notifications could not be created:',
          notificationError.message
        );
      });
    }

    return res.status(200).json({
      success: true,

      message:
        !wasPublished &&
        quiz.status === 'published'
          ? 'Quiz updated and published successfully'
          : 'Quiz updated successfully',

      quiz
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Publish quiz
 * @route   PATCH /api/quizzes/:id/publish
 * @access  Private/Teacher
 */
const publishQuiz = async (
  req,
  res,
  next
) => {
  try {
    const quiz = await Quiz.findById(
      req.params.id
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (
      quiz.createdBy.toString() !==
        req.user.id &&
      req.user.role !== 'Admin'
    ) {
      return res.status(403).json({
        success: false,
        message:
          'You are not authorized to publish this quiz'
      });
    }

    const wasPublished =
      quiz.status === 'published';

    quiz.status = 'published';

    if (!quiz.accessCode) {
      quiz.accessCode =
        await generateUniqueAccessCode();
    }

    if (!wasPublished) {
      quiz.publishedAt = new Date();
    }

    const selectedSubject = quiz.subject
      ? await Subject.findById(quiz.subject)
      : null;

    quiz.targetStudents = selectedSubject
      ? await resolveQuizAudienceStudents(
          selectedSubject
        )
      : await resolveAllActiveStudents();

    await quiz.save();

    if (!wasPublished) {
      notifyQuizPublished(
        quiz,
        selectedSubject
      ).catch((notificationError) => {
        console.error(
          'Quiz published, but student notifications could not be created:',
          notificationError.message
        );
      });
    }

    return res.status(200).json({
      success: true,
      message:
        'Quiz published to the system successfully',
      quiz
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete quiz and questions
 * @route   DELETE /api/quizzes/:id
 * @access  Private/Teacher
 */
const deleteQuiz = async (
  req,
  res,
  next
) => {
  try {
    const quiz = await Quiz.findById(
      req.params.id
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (
      quiz.createdBy.toString() !==
        req.user.id &&
      req.user.role !== 'Admin'
    ) {
      return res.status(403).json({
        success: false,
        message:
          'You are not authorized to delete this quiz'
      });
    }

    await Question.deleteMany({
      quiz: quiz._id
    });

    await Quiz.findByIdAndDelete(
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message:
        'Quiz and all its questions deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate quiz using Gemini AI
 * @route   POST /api/quizzes/generate-ai
 * @access  Private/Teacher
 */
const generateQuizQuestionsWithAI = async (
  req,
  res
) => {
  try {
    const {
      topic,
      numberOfQuestions = 5,
      mcqCount = 0,
      shortCount = 0,
      difficulty = 'medium',
      questionType = 'mcq'
    } = req.body;

    if (
      !topic ||
      topic.trim().length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Topic is required'
      });
    }

    if (
      ![
        'easy',
        'medium',
        'hard'
      ].includes(difficulty)
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Difficulty must be easy, medium, or hard'
      });
    }

    if (
      ![
        'mcq',
        'short',
        'mixed'
      ].includes(questionType)
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Question type must be mcq, short, or mixed'
      });
    }

    let generatedQuestions = [];

    if (questionType === 'mixed') {
      const requestedMcqs =
        Number(mcqCount);

      const requestedShortAnswers =
        Number(shortCount);

      const total =
        requestedMcqs +
        requestedShortAnswers;

      if (
        !Number.isInteger(requestedMcqs) ||
        requestedMcqs < 1
      ) {
        return res.status(400).json({
          success: false,
          message:
            'Select at least one multiple-choice question.'
        });
      }

      if (
        !Number.isInteger(
          requestedShortAnswers
        ) ||
        requestedShortAnswers < 1
      ) {
        return res.status(400).json({
          success: false,
          message:
            'Select at least one short-answer question.'
        });
      }

      if (total > 20) {
        return res.status(400).json({
          success: false,
          message:
            'The total number of questions cannot exceed 20.'
        });
      }

      const [
        mcqs,
        shortAnswers
      ] = await Promise.all([
        generateQuizWithAI({
          topic: topic.trim(),

          numberOfQuestions:
            requestedMcqs,

          difficulty,

          questionType: 'mcq'
        }),

        generateQuizWithAI({
          topic: topic.trim(),

          numberOfQuestions:
            requestedShortAnswers,

          difficulty,

          questionType: 'short'
        })
      ]);

      const maxLength = Math.max(
        mcqs.length,
        shortAnswers.length
      );

      for (
        let index = 0;
        index < maxLength;
        index += 1
      ) {
        if (mcqs[index]) {
          generatedQuestions.push(
            mcqs[index]
          );
        }

        if (shortAnswers[index]) {
          generatedQuestions.push(
            shortAnswers[index]
          );
        }
      }
    } else {
      const requestedCount =
        questionType === 'mcq'
          ? Number(mcqCount) ||
            Number(numberOfQuestions)
          : Number(shortCount) ||
            Number(numberOfQuestions);

      if (
        !Number.isInteger(requestedCount) ||
        requestedCount < 1 ||
        requestedCount > 20
      ) {
        return res.status(400).json({
          success: false,
          message:
            'Number of questions must be between 1 and 20'
        });
      }

      generatedQuestions =
        await generateQuizWithAI({
          topic: topic.trim(),

          numberOfQuestions:
            requestedCount,

          difficulty,

          questionType
        });
    }

    return res.status(200).json({
      success: true,

      message:
        'Questions generated successfully',

      questions: generatedQuestions,

      count: generatedQuestions.length,

      breakdown: {
        mcq: generatedQuestions.filter(
          (question) =>
            question.type === 'mcq'
        ).length,

        short: generatedQuestions.filter(
          (question) =>
            question.type === 'short'
        ).length
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,

      message:
        error.message ||
        'Failed to generate quiz questions'
    });
  }
};

/**
 * @desc    Import quiz file
 * @route   POST /api/quizzes/import
 * @access  Private/Teacher
 */
const importQuizFile = async (
  req,
  res,
  next
) => {
  let createdQuiz = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Import file is required.'
      });
    }

    const payload = parseQuizImport(
      req.file.buffer,
      req.file.originalname
    );

    const {
      title: importedTitle,
      category: importedCategory,
      timeLimit: importedTimeLimit,
      description: importedDescription,
      questions: importedQuestions,
      subject: importedSubject
    } = payload;

    const {
      subjectId,
      status = 'published',
      description,
      category,
      title,
      evaluationMode = 'teacher_review'
    } = req.body;

    const requestedStatus =
      status === 'published'
        ? 'published'
        : 'draft';

    const quizTitle =
      title ||
      importedTitle ||
      `Imported Quiz ${Date.now()}`;

    const quizCategory =
      category ||
      importedCategory ||
      'Imported';

    const quizTimeLimit =
      parseInt(importedTimeLimit, 10) || 30;

    const quizDescription =
      description ||
      importedDescription ||
      '';

    const quizQuestions =
      Array.isArray(importedQuestions)
        ? importedQuestions
        : [];

    if (quizQuestions.length === 0) {
      return res.status(400).json({
        success: false,
        message:
          'Imported quiz must contain at least one question.'
      });
    }

    let selectedSubject = null;

    const finalSubjectId =
      subjectId ||
      importedSubject ||
      null;

    if (finalSubjectId) {
      selectedSubject =
        await Subject.findById(
          finalSubjectId
        );

      if (!selectedSubject) {
        selectedSubject =
          await Subject.findOne({
            code: finalSubjectId
              .toString()
              .trim()
              .toUpperCase()
          });
      }

      if (!selectedSubject) {
        return res.status(404).json({
          success: false,
          message:
            'Subject not found for quiz import.'
        });
      }

      if (
        req.user.role === 'Teacher' &&
        (
          !selectedSubject.teacherId ||
          selectedSubject.teacherId.toString() !==
            req.user.id
        )
      ) {
        return res.status(403).json({
          success: false,
          message:
            'You can only import quizzes for your assigned subjects.'
        });
      }
    }

    const targetStudents = selectedSubject
      ? await resolveQuizAudienceStudents(
          selectedSubject
        )
      : await resolveAllActiveStudents();

    createdQuiz = await Quiz.create({
      title: quizTitle,

      description: quizDescription,

      subject: selectedSubject
        ? selectedSubject._id
        : null,

      category: quizCategory,

      timeLimit: quizTimeLimit,

      difficulty: 'Intermediate',

      createdBy: req.user.id,

      status: requestedStatus,

      publishedAt:
        requestedStatus === 'published'
          ? new Date()
          : null,

      expiresAt: null,

      targetStudents,

      accessCode:
        await generateUniqueAccessCode(),

      evaluationMode: [
        'automatic',
        'teacher_review'
      ].includes(evaluationMode)
        ? evaluationMode
        : 'teacher_review',

      attachments: []
    });

    const normalizedQuestions = quizQuestions.map(
      (question, index) => {
        const questionType =
          question.type === 'mcq'
            ? 'mcq'
            : 'short';

        return {
          quiz: createdQuiz._id,

          type: questionType,

          text:
            question.text ||
            question.questionText ||
            question.prompt ||
            'Imported question',

          options:
            questionType === 'mcq'
              ? question.options || []
              : undefined,

          correctAnswer:
            questionType === 'mcq'
              ? question.correctAnswer || ''
              : null,

          rubric:
            questionType === 'short'
              ? question.rubric || ''
              : null,

          hint: question.hint || '',

          marks:
            parseFloat(
              question.marks || 1
            ) || 1,

          orderIndex:
            question.orderIndex ?? index
        };
      }
    );

    const savedQuestions =
      await Question.insertMany(
        normalizedQuestions
      );

    createdQuiz.questions =
      savedQuestions.map(
        (question) => question._id
      );

    createdQuiz.totalMarks =
      savedQuestions.reduce(
        (total, question) =>
          total + Number(question.marks || 0),
        0
      );

    await createdQuiz.save();

    if (createdQuiz.status === 'published') {
      notifyQuizPublished(
        createdQuiz,
        selectedSubject
      ).catch((notificationError) => {
        console.error(
          'Imported quiz published, but notifications failed:',
          notificationError.message
        );
      });
    }

    return res.status(201).json({
      success: true,

      message:
        createdQuiz.status === 'published'
          ? 'Quiz imported and published successfully.'
          : 'Quiz imported and saved as draft successfully.',

      quiz: createdQuiz
    });
  } catch (error) {
    if (createdQuiz?._id) {
      await Promise.allSettled([
        Question.deleteMany({
          quiz: createdQuiz._id
        }),

        Quiz.findByIdAndDelete(
          createdQuiz._id
        )
      ]);
    }

    next(error);
  }
};

/**
 * @desc    Upload quiz attachment
 * @route   POST /api/quizzes/upload
 * @access  Private/Teacher
 */
const uploadQuizAttachment = async (
  req,
  res,
  next
) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message:
          'Attachment file is required.'
      });
    }

    const result =
      await uploadFromBuffer(req);

    return res.status(201).json({
      success: true,

      attachment: {
        filename:
          req.file.originalname,

        url:
          result.secure_url,

        publicId:
          result.public_id,

        mimeType:
          req.file.mimetype,

        size:
          req.file.size
      }
    });
  } catch (error) {
    next(error);
  }
};


const getOrderedQuizQuestions = (quizId) =>
  Question.find({ quiz: quizId }).sort({ orderIndex: 1 });

const getQuestionDeadline = (question, startedAt = new Date()) => {
  const seconds = Number(question?.timeLimitSeconds || 0);
  return seconds > 0 ? new Date(startedAt.getTime() + seconds * 1000) : null;
};

const finishLiveProgressAtGlobalDeadline = async (progress, questions, now = new Date()) => {
  const answeredIds = new Set(progress.responses.map((response) => String(response.question)));
  const remaining = questions
    .filter((question) => !answeredIds.has(String(question._id)))
    .map((question) => ({
      question: question._id,
      questionType: question.type,
      answer: '',
      isCorrect: question.type === 'mcq' ? false : null,
      points: 0,
      maxMarks: Number(question.marks || 0),
      timedOut: true,
      elapsedSeconds: 0,
      submittedAt: now
    }));
  if (remaining.length) progress.responses.push(...remaining);
  progress.status = 'completed';
  progress.completedAt = now;
  progress.awaitingNextQuestion = false;
  progress.questionDeadline = null;
  await progress.save();
  return progress;
};

const getLiveProgressPayload = (progress, questions) => ({
  currentQuestionIndex: progress.currentQuestionIndex,
  questionStartedAt: progress.questionStartedAt,
  questionDeadline: progress.questionDeadline,
  globalDeadline: progress.globalDeadline,
  awaitingNextQuestion: progress.awaitingNextQuestion,
  status: progress.status,
  completed: progress.status === 'completed',
  totalQuestions: questions.length,
  answeredQuestions: progress.responses.length,
  score: Number(progress.totalScore || 0),
  responses: progress.responses.map((response) => ({
    questionId: response.question.toString(),
    answer: response.answer,
    isCorrect: response.isCorrect,
    points: response.points,
    timedOut: response.timedOut
  }))
});

/**
 * Start or resume the timed, question-by-question live round.
 * POST /api/quizzes/:id/live/start
 */
const startLiveQuizProgress = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz || quiz.status !== 'published') {
      return res.status(404).json({ success: false, message: 'Published quiz not found.' });
    }

    if (req.user.isGuest && String(req.user.guestQuizId) !== String(quiz._id)) {
      return res.status(403).json({ success: false, message: 'This guest session is not assigned to this quiz.' });
    }

    const questions = await getOrderedQuizQuestions(quiz._id);
    if (!questions.length || !questions.some((question) => Number(question.timeLimitSeconds) > 0)) {
      return res.status(400).json({ success: false, message: 'This quiz does not use individual question timers.' });
    }

    const activeSession = await ActivityLog.findOne({
      userId: req.user.id,
      quizId: quiz._id,
      isQuizSession: true,
      monitoringStatus: { $ne: 'completed' }
    }).sort({ createdAt: -1 });

    if (!activeSession) {
      return res.status(403).json({ success: false, message: 'Open the quiz with its access code before starting the timed round.' });
    }

    if (activeSession.isLocked) {
      return res.status(423).json({ success: false, message: 'This quiz is locked by the integrity monitor.' });
    }

    const existingSubmission = await Submission.exists({ student: req.user.id, quiz: quiz._id });
    if (existingSubmission) {
      return res.status(409).json({ success: false, message: 'This quiz has already been submitted.' });
    }

    const quizStart = new Date(activeSession.loginTime || activeSession.createdAt || Date.now());
    const globalDeadline = new Date(quizStart.getTime() + Number(quiz.timeLimit || 1) * 60 * 1000);

    let progress = await QuizLiveProgress.findOne({ quiz: quiz._id, student: req.user.id });
    if (!progress) {
      const startedAt = new Date();
      progress = await QuizLiveProgress.create({
        quiz: quiz._id,
        student: req.user.id,
        currentQuestionIndex: 0,
        questionStartedAt: startedAt,
        questionDeadline: getQuestionDeadline(questions[0], startedAt),
        globalDeadline,
        responses: [],
        totalScore: 0,
        awaitingNextQuestion: false,
        status: 'in_progress'
      });
    } else {
      let changed = false;
      if (!progress.globalDeadline) {
        progress.globalDeadline = globalDeadline;
        changed = true;
      }
      if (progress.status === 'in_progress' && !progress.awaitingNextQuestion && !progress.questionStartedAt) {
        progress.questionStartedAt = new Date();
        progress.questionDeadline = getQuestionDeadline(questions[progress.currentQuestionIndex], progress.questionStartedAt);
        changed = true;
      }
      if (changed) await progress.save();
    }

    if (progress.status === 'in_progress' && progress.globalDeadline && Date.now() >= new Date(progress.globalDeadline).getTime()) {
      await finishLiveProgressAtGlobalDeadline(progress, questions);
    }

    return res.status(200).json({
      success: true,
      progress: getLiveProgressPayload(progress, questions),
      serverTime: new Date()
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Store one answer on the server before the live leaderboard is shown.
 * POST /api/quizzes/:id/live/answer
 */
const recordLiveQuizAnswer = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found.' });

    const questions = await getOrderedQuizQuestions(quiz._id);
    const progress = await QuizLiveProgress.findOne({ quiz: quiz._id, student: req.user.id });
    if (!progress) return res.status(404).json({ success: false, message: 'Timed quiz session not found. Reopen the quiz.' });
    const activeSession = await ActivityLog.findOne({
      userId: req.user.id,
      quizId: quiz._id,
      isQuizSession: true,
      monitoringStatus: { $ne: 'completed' }
    }).sort({ createdAt: -1 });
    if (!activeSession) return res.status(403).json({ success: false, message: 'The quiz monitoring session is no longer active.' });
    if (activeSession.isLocked) return res.status(423).json({ success: false, message: 'This quiz is locked by the integrity monitor.' });
    if (progress.status !== 'in_progress') {
      return res.status(409).json({ success: false, message: 'This quiz round has already finished.' });
    }
    const requestTime = new Date();
    if (progress.globalDeadline && requestTime.getTime() >= new Date(progress.globalDeadline).getTime()) {
      await finishLiveProgressAtGlobalDeadline(progress, questions, requestTime);
      return res.status(200).json({ success: true, timedOut: true, globalExpired: true, completed: true, progress: getLiveProgressPayload(progress, questions) });
    }
    if (progress.awaitingNextQuestion) {
      return res.status(409).json({ success: false, message: 'View the live rankings before moving to the next question.' });
    }

    const index = progress.currentQuestionIndex;
    const question = questions[index];
    if (!question || String(question._id) !== String(req.body.questionId)) {
      return res.status(409).json({ success: false, message: 'The active question has changed. Refresh the quiz to continue.' });
    }

    const alreadyRecorded = progress.responses.some((response) => String(response.question) === String(question._id));
    if (alreadyRecorded) {
      return res.status(409).json({ success: false, message: 'This question has already been locked.' });
    }

    const now = new Date();
    const deadlinePassed = Boolean(progress.questionDeadline && now.getTime() > new Date(progress.questionDeadline).getTime());
    const timedOut = deadlinePassed;
    const answer = timedOut ? '' : String(req.body.answer || '').trim();
    const isCorrect = question.type === 'mcq'
      ? (!timedOut && gradeMCQAnswer(answer, question.correctAnswer, question.marks).isCorrect)
      : null;
    const points = question.type === 'mcq' && isCorrect ? Number(question.marks) : 0;
    const elapsedSeconds = progress.questionStartedAt
      ? Math.max(0, Math.round((now.getTime() - new Date(progress.questionStartedAt).getTime()) / 1000))
      : 0;

    const response = {
      question: question._id,
      questionType: question.type,
      answer,
      isCorrect,
      points,
      maxMarks: Number(question.marks || 0),
      timedOut,
      elapsedSeconds,
      submittedAt: now
    };

    const updated = await QuizLiveProgress.findOneAndUpdate(
      {
        _id: progress._id,
        currentQuestionIndex: index,
        awaitingNextQuestion: false,
        'responses.question': { $ne: question._id }
      },
      {
        $push: { responses: response },
        $inc: { totalScore: points },
        $set: {
          awaitingNextQuestion: true,
          questionDeadline: null,
          lastAnsweredAt: now
        }
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({ success: false, message: 'This answer was already received. Refresh the live rankings.' });
    }

    return res.status(200).json({
      success: true,
      timedOut,
      pointsAwarded: points,
      awaitingNextQuestion: true,
      progress: getLiveProgressPayload(updated, questions)
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Start the next timer only after the participant has seen the round board.
 * POST /api/quizzes/:id/live/advance
 */
const advanceLiveQuizQuestion = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found.' });

    const questions = await getOrderedQuizQuestions(quiz._id);
    const progress = await QuizLiveProgress.findOne({ quiz: quiz._id, student: req.user.id });
    if (!progress) return res.status(404).json({ success: false, message: 'Timed quiz session not found.' });
    if (progress.status !== 'completed') {
      const activeSession = await ActivityLog.findOne({
        userId: req.user.id,
        quizId: quiz._id,
        isQuizSession: true,
        monitoringStatus: { $ne: 'completed' }
      }).sort({ createdAt: -1 });
      if (!activeSession) return res.status(403).json({ success: false, message: 'The quiz monitoring session is no longer active.' });
      if (activeSession.isLocked) return res.status(423).json({ success: false, message: 'This quiz is locked by the integrity monitor.' });
    }

    if (progress.status === 'completed') {
      return res.status(200).json({ success: true, completed: true, progress: getLiveProgressPayload(progress, questions) });
    }
    if (progress.globalDeadline && Date.now() >= new Date(progress.globalDeadline).getTime()) {
      await finishLiveProgressAtGlobalDeadline(progress, questions);
      return res.status(200).json({ success: true, completed: true, globalExpired: true, progress: getLiveProgressPayload(progress, questions) });
    }
    if (!progress.awaitingNextQuestion) {
      return res.status(409).json({ success: false, message: 'Answer the current question before advancing.' });
    }

    const nextIndex = progress.currentQuestionIndex + 1;
    if (nextIndex >= questions.length) {
      progress.status = 'completed';
      progress.completedAt = new Date();
      progress.awaitingNextQuestion = false;
      progress.questionDeadline = null;
      await progress.save();
      return res.status(200).json({ success: true, completed: true, progress: getLiveProgressPayload(progress, questions) });
    }

    const startedAt = new Date();
    progress.currentQuestionIndex = nextIndex;
    progress.questionStartedAt = startedAt;
    progress.questionDeadline = getQuestionDeadline(questions[nextIndex], startedAt);
    progress.awaitingNextQuestion = false;
    await progress.save();

    return res.status(200).json({
      success: true,
      completed: false,
      progress: getLiveProgressPayload(progress, questions),
      serverTime: startedAt
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Pollable live standings, scoped to one quiz.
 * GET /api/quizzes/:id/live/leaderboard
 */
const getLiveQuizLeaderboard = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id).select('title createdBy');
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found.' });

    if (req.user.role === 'Teacher' && String(quiz.createdBy) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You cannot view this quiz leaderboard.' });
    }

    const ownProgress = await QuizLiveProgress.exists({ quiz: quiz._id, student: req.user.id });
    if (req.user.role === 'Student' && !ownProgress) {
      return res.status(403).json({ success: false, message: 'Join this quiz before viewing its live rankings.' });
    }

    const rows = await QuizLiveProgress.find({ quiz: quiz._id })
      .populate('student', 'name rollNo department avatar profileImage isGuest')
      .lean();

    const leaderboard = rows
      .filter((row) => row.student)
      .map((row) => {
        const responses = row.responses || [];
        const correctCount = responses.filter((item) => item.isCorrect === true).length;
        const elapsedSeconds = responses.reduce((total, item) => total + Number(item.elapsedSeconds || 0), 0);
        return {
          studentId: String(row.student._id),
          name: row.student.name,
          rollNo: row.student.rollNo || (row.student.isGuest ? 'Guest' : 'N/A'),
          department: row.student.department || '',
          avatar: row.student.avatar || row.student.profileImage || null,
          points: Number(row.totalScore || 0),
          pendingReview: responses.filter((item) => item.questionType === 'short' && String(item.answer || '').trim().length > 0).length,
          questionsAnswered: responses.length,
          correctAnswers: correctCount,
          elapsedSeconds,
          currentQuestionIndex: row.currentQuestionIndex,
          status: row.status,
          lastUpdatedAt: row.updatedAt
        };
      })
      .sort((a, b) =>
        b.points - a.points ||
        b.correctAnswers - a.correctAnswers ||
        a.elapsedSeconds - b.elapsedSeconds ||
        a.name.localeCompare(b.name)
      )
      .map((entry, index) => ({ ...entry, rank: index + 1 }));

    return res.status(200).json({
      success: true,
      quiz: { _id: quiz._id, title: quiz.title },
      totalQuestions: (await getOrderedQuizQuestions(quiz._id)).length,
      leaderboard,
      updatedAt: new Date()
    });
  } catch (error) {
    next(error);
  }
};


module.exports = {
  getQuizzes,
  getQuizById,
  createGuestQuizSession,
  startLiveQuizProgress,
  recordLiveQuizAnswer,
  advanceLiveQuizQuestion,
  getLiveQuizLeaderboard,
  findQuizByAccessCode,
  accessQuiz,
  regenerateQuizAccessCode,
  createQuiz,
  updateQuiz,
  publishQuiz,
  deleteQuiz,
  generateQuizQuestionsWithAI,
  uploadQuizAttachment,
  importQuizFile
};