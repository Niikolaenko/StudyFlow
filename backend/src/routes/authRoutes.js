
const express = require('express');
const passport = require('../config/passport');
const requireAuth = require('../middlewares/requireAuth');

const router = express.Router();


router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account',
  })
);


router.get(
  '/google/callback',
  passport.authenticate('google', {
    failureRedirect: 'http://localhost:5173/login?error=auth_failed',
    session: true,
  }),
  (req, res) => {
    res.redirect('http://localhost:5173/');
  }
);


router.get('/me', requireAuth, (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user.id,
      email: req.user.email,
      fullName: req.user.fullName,
      groupName: req.user.groupName,
      avatarUrl: req.user.avatarUrl,
    },
  });
});


// Update the current user's study group
router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const { groupName } = req.body || {};

    if (typeof groupName !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Навчальна група має бути текстом.',
      });
    }

    const normalizedGroup = groupName.trim();

    if (normalizedGroup.length > 50) {
      return res.status(400).json({
        success: false,
        message: 'Назва групи не може перевищувати 50 символів.',
      });
    }

    // Update only the authenticated user's group
    req.user.groupName = normalizedGroup || null;

    await req.user.save({
      fields: ['groupName'],
    });

    return res.status(200).json({
      success: true,
      message: 'Навчальну групу оновлено.',
      user: {
        id: req.user.id,
        email: req.user.email,
        fullName: req.user.fullName,
        groupName: req.user.groupName,
        avatarUrl: req.user.avatarUrl,
      },
    });
  } catch (error) {
    return next(error);
  }
});


router.post('/logout', requireAuth, (req, res, next) => {
  req.logout((error) => {
    if (error) {
      return next(error);
    }

    req.session.destroy((sessionError) => {
      if (sessionError) {
        return next(sessionError);
      }

      res.clearCookie('studyflow.sid', {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/',
      });

      return res.status(200).json({
        success: true,
        message: 'Ви успішно вийшли із системи',
      });
    });
  });
});

module.exports = router;
