const requireAuth = (req, res, next) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }

  return res.status(401).json({
    success: false,
    message: 'Необхідно авторизуватися для доступу до цього ресурсу',
  });
};

module.exports = requireAuth;
