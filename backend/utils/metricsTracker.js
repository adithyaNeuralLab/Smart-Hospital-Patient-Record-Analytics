const MAX_RECENT_ERRORS = 50;

class MetricsTracker {
  constructor() {
    this.startedAt = Date.now();
    this.totalRequests = 0;
    this.errorRequests = 0;
    this.statusCounts = {};
    this.recentErrors = [];
    this.avgLatencyMs = 0;
  }

  recordRequest(req, res, durationMs) {
    this.totalRequests++;
    const codeGroup = `${Math.floor(res.statusCode / 100)}xx`;
    this.statusCounts[codeGroup] = (this.statusCounts[codeGroup] || 0) + 1;
    this.avgLatencyMs =
      this.totalRequests === 1
        ? durationMs
        : Number(((this.avgLatencyMs * (this.totalRequests - 1) + durationMs) / this.totalRequests).toFixed(2));
  }

  recordError(req, err, statusCode = 500) {
    this.errorRequests++;
    this.recentErrors.unshift({
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.originalUrl,
      statusCode,
      message: err?.message || 'Error',
    });
    if (this.recentErrors.length > MAX_RECENT_ERRORS) {
      this.recentErrors.length = MAX_RECENT_ERRORS;
    }
  }

  getSnapshot() {
    const mem = process.memoryUsage();
    return {
      uptimeSeconds: Math.floor((Date.now() - this.startedAt) / 1000),
      totalRequests: this.totalRequests,
      errorRequests: this.errorRequests,
      avgLatencyMs: this.avgLatencyMs,
      statusCounts: this.statusCounts,
      memoryMb: {
        rss: Math.round(mem.rss / 1024 / 1024),
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
      },
      recentErrors: this.recentErrors.slice(0, 15),
    };
  }
}

module.exports = new MetricsTracker();
