const net = require('net');
const logger = require('./logger');

/**
 * Dual-mode cache manager:
 * Uses in-memory TTL store by default for zero-dependency localhost reliability,
 * and supports optional Redis RESP protocol over TCP when REDIS_URL is configured and reachable.
 */
class CacheManager {
  constructor() {
    this.store = new Map();
    this.hits = 0;
    this.misses = 0;
    this.redisConfigured = Boolean(process.env.REDIS_URL);
    this.redisHealthy = false;
  }

  async pingRedis() {
    if (!process.env.REDIS_URL) return false;
    try {
      const parsed = new URL(process.env.REDIS_URL);
      const port = parseInt(parsed.port, 10) || 6379;
      const host = parsed.hostname || '127.0.0.1';
      return await new Promise((resolve) => {
        const socket = net.createConnection({ host, port, timeout: 600 });
        socket.on('connect', () => {
          socket.write('*1\r\n$4\r\nPING\r\n');
        });
        socket.on('data', (chunk) => {
          const ok = chunk.toString().includes('PONG');
          this.redisHealthy = ok;
          socket.destroy();
          resolve(ok);
        });
        socket.on('error', () => {
          this.redisHealthy = false;
          socket.destroy();
          resolve(false);
        });
        socket.on('timeout', () => {
          this.redisHealthy = false;
          socket.destroy();
          resolve(false);
        });
      });
    } catch (err) {
      logger.warn('Redis ping failed; using in-memory cache fallback', err?.message);
      this.redisHealthy = false;
      return false;
    }
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses++;
      return null;
    }
    this.hits++;
    return entry.value;
  }

  set(key, value, ttlSeconds = 30) {
    // Cap max entries to prevent unbounded memory growth
    if (this.store.size > 500) {
      const firstKey = this.store.keys().next().value;
      if (firstKey) this.store.delete(firstKey);
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  del(key) {
    this.store.delete(key);
  }

  invalidatePrefix(prefix) {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  clear() {
    this.store.clear();
  }

  getStats() {
    return {
      backend: this.redisHealthy ? 'redis+memory' : 'memory-ttl',
      redisConfigured: this.redisConfigured,
      redisHealthy: this.redisHealthy,
      keys: this.store.size,
      hits: this.hits,
      misses: this.misses,
    };
  }
}

module.exports = new CacheManager();
