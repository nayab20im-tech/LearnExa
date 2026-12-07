const jwt = require('jsonwebtoken');
const User = require('../models/User.model');

const guestRouteAllowed = (req, guestQuizId) => {
  const method = req.method.toUpperCase();
  const path = req.originalUrl.split('?')[0];

  if (method === 'GET' && path === '/api/auth/me') {
    return true;
  }

  if (
    method === 'POST' &&
    path === `/api/quizzes/${guestQuizId}/access`
  ) {
    return true;
  }

  if (
    method === 'POST' &&
    path === '/api/activity/start' &&
    String(req.body?.quizId || '') === guestQuizId
  ) {
    return true;
  }

  if (
    method === 'PUT' &&
    path === '/api/activity/update' &&
    String(req.body?.quizId || '') === guestQuizId
  ) {
    return true;
  }

  if (
    method === 'POST' &&
    path === '/api/activity/end' &&
    String(req.body?.quizId || '') === guestQuizId
  ) {
    return true;
  }

  const statusMatch = path.match(/^\/api\/activity\/status\/([^/]+)$/);
  if (
    method === 'GET' &&
    statusMatch &&
    statusMatch[1] === guestQuizId
  ) {
    return true;
  }

  if (method === 'POST' && path === `/api/quizzes/${guestQuizId}/live/start`) return true;

  if (method === 'POST' && path === `/api/quizzes/${guestQuizId}/live/answer`) return true;

  if (method === 'POST' && path === `/api/quizzes/${guestQuizId}/live/advance`) return true;

  if (method === 'GET' && path === `/api/quizzes/${guestQuizId}/live/leaderboard`) return true;

  if (
    method === 'POST' &&
    path === '/api/submissions' &&
    String(req.body?.quizId || '') === guestQuizId
  ) {
    return true;
  }

  // Submission controllers perform an ownership check against the guest user ID.
  if (
    method === 'GET' &&
    /^\/api\/submissions\/[a-f\d]{24}(?:\/report)?$/i.test(path)
  ) {
    return true;
  }

  return false;
};

const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token && req.cookies?.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Token is invalid. User not found.',
      });
    }

    if (user.status === 'Suspended') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Contact admin.',
      });
    }

    if (decoded.guest) {
      const guestQuizId = String(user.guestQuizId || '');

      if (
        !user.isGuest ||
        !guestQuizId ||
        guestQuizId !== String(decoded.quizId || '') ||
        !user.guestSessionExpiresAt ||
        new Date(user.guestSessionExpiresAt) <= new Date()
      ) {
        return res.status(401).json({
          success: false,
          message: 'This guest quiz session has expired. Join again using your access code.',
        });
      }

      if (!guestRouteAllowed(req, guestQuizId)) {
        return res.status(403).json({
          success: false,
          message: 'Guest access is limited to the quiz joined with your code.',
        });
      }
    } else if (user.isGuest) {
      return res.status(401).json({
        success: false,
        message: 'Guest accounts must use their temporary quiz session.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid token.' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token has expired.' });
    }
    next(error);
  }
};

module.exports = { protect, guestRouteAllowed };
