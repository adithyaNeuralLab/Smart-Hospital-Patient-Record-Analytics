const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');

async function recordAuditEvent({
  user,
  action,
  resourceType,
  resourceId = '',
  method = '',
  path = '',
  statusCode = 200,
  ipAddress = '',
  details = '',
}) {
  try {
    await AuditLog.create({
      actorId: user?._id || undefined,
      actorEmail: user?.email || 'anonymous',
      actorRole: user?.role || 'anonymous',
      action,
      resourceType,
      resourceId: String(resourceId || ''),
      method,
      path,
      statusCode,
      ipAddress,
      details,
    });
  } catch (err) {
    logger.warn('Audit log write skipped', err?.message);
  }
}

function auditTrail(resourceType, actionLabel) {
  return (req, res, next) => {
    res.on('finish', () => {
      if (res.statusCode < 500) {
        recordAuditEvent({
          user: req.user,
          action: actionLabel || `${req.method} ${resourceType}`,
          resourceType,
          resourceId: req.params?.id || '',
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          ipAddress: req.ip || req.socket?.remoteAddress || '',
        });
      }
    });
    next();
  };
}

module.exports = { recordAuditEvent, auditTrail };
