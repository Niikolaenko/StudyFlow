const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

const { User } = require('../models');

// Google OAuth Strategy
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const googleId = profile.id;
        const email = profile.emails?.[0]?.value?.toLowerCase().trim();
        const emailVerified = profile._json?.email_verified === true;

        const fullName =
          profile.displayName ||
          [profile.name?.givenName, profile.name?.familyName]
            .filter(Boolean)
            .join(' ');

        const avatarUrl = profile.photos?.[0]?.value || null;

        // Check required Google profile data
        if (!googleId || !email || !fullName) {
          return done(null, false);
        }

        // Only verified Google accounts are allowed
        if (!emailVerified) {
          return done(null, false);
        }

        // Only university email addresses are allowed
        if (!email.endsWith('@nure.ua')) {
          return done(null, false);
        }

        // Find user by Google ID
        let user = await User.findOne({
          where: { googleId },
        });

        if (user) {
          return done(null, user);
        }

        // Check whether this email already exists
        user = await User.findOne({
          where: { email },
        });

        if (user) {
          // Do not overwrite an existing Google account link
          if (user.googleId && user.googleId !== googleId) {
            return done(null, false);
          }

          user.googleId = googleId;
          user.fullName = fullName;
          user.avatarUrl = avatarUrl;

          await user.save();

          return done(null, user);
        }

        // Create a new user
        user = await User.create({
          googleId,
          email,
          fullName,
          avatarUrl,
        });

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }
  )
);

// Save user ID in session
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Restore user from database
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findByPk(id);

    done(null, user || false);
  } catch (error) {
    done(error);
  }
});

module.exports = passport;
