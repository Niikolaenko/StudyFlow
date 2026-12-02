
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const session = require('express-session');

const passport = require('./config/passport');
const sequelize = require('./config/database');

// Load models and relationships
require('./models');

// Routes
const subjectRoutes = require('./routes/subjectRoutes');
const authRoutes = require('./routes/authRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const scheduleImportRoutes = require(
  './routes/scheduleImportRoutes'
);
const taskRoutes = require('./routes/taskRoutes');

// Error handler
const errorHandler = require('./middlewares/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// Validate session configuration
if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is not defined in .env');
}

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: 'http://localhost:5173',
    credentials: true,
  })
);

// Session configuration
app.use(
  session({
    name: 'studyflow.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false, // Local development only
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

// Passport initialization
app.use(passport.initialize());
app.use(passport.session());

// Larger JSON payload only for schedule import confirmation
app.use(
  '/api/schedule/import/confirm',
  express.json({ limit: '256kb' })
);

// Default JSON limit for other API endpoints
app.use(express.json({ limit: '10kb' }));

// API health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'StudyFlow API is running',
  });
});

// Authentication routes
app.use('/auth', authRoutes);

// Subject routes
app.use('/api/subjects', subjectRoutes);

// Task routes
app.use('/api/tasks', taskRoutes);

// Schedule import routes
app.use('/api/schedule/import', scheduleImportRoutes);

// Schedule routes
app.use('/api/schedule', scheduleRoutes);

// Global error handler
app.use(errorHandler);

// Start server after database connection
const startServer = async () => {
  try {
    await sequelize.authenticate();

    console.log(
      'MySQL connection established successfully.'
    );

    await sequelize.sync();

    console.log(
      'Database tables synchronized successfully.'
    );

    app.listen(PORT, () => {
      console.log(
        `StudyFlow API is running on port ${PORT}`
      );
      console.log(`URL: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Unable to start the server.');
    console.error(error.message);

    process.exit(1);
  }
};

startServer();
