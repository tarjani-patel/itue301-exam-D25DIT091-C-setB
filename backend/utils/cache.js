const NodeCache = require('node-cache');

const DOCTORS_CACHE_TTL_SECONDS = 60;

const CACHE_KEYS = {
  ALL_DOCTORS: 'doctors:all',
};

const appCache = new NodeCache({
  stdTTL: DOCTORS_CACHE_TTL_SECONDS,
  checkperiod: 120,
});

module.exports = {
  appCache,
  CACHE_KEYS,
  DOCTORS_CACHE_TTL_SECONDS,
};
