const path = require('path');
const dotenv = require('dotenv');

/**
 * Load environment variables from backend/.env first, falling back to root .env.
 */
const loadEnv = () => {
  const backendEnv = path.resolve(__dirname, '../.env');
  const rootEnv = path.resolve(__dirname, '../../.env');

  dotenv.config({ path: backendEnv });
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    dotenv.config({ path: rootEnv });
  }
};

module.exports = loadEnv;
