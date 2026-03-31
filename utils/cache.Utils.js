// utils/cacheUtil.js
const cache = new Map();

export const setCache = (key, value) => {
  cache.set(key, value);
};

export const getCache = (key) => {
  return cache.get(key);
};

export const deleteCache = (key) => {
  cache.delete(key);
};

// remove any cache entries whose key starts with the given prefix
export const clearCacheByPrefix = (prefix) => {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) {
      cache.delete(key);
    }
  }
};
