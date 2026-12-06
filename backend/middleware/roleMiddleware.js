const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'User unauthenticated' });
    }
    // super_admin inherits all admin and clinical role access
    if (req.user.role === 'super_admin') {
      return next();
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `User role '${req.user.role}' is not authorized to access this resource`,
      });
    }
    next();
  };
};

const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'User unauthenticated' });
    }
    if (req.user.role === 'super_admin' || req.user.role === 'admin') {
      return next();
    }
    if (Array.isArray(req.user.permissions) && req.user.permissions.includes(permission)) {
      return next();
    }
    return res.status(403).json({
      message: `Missing required permission: ${permission}`,
    });
  };
};

module.exports = { authorize, requirePermission };
