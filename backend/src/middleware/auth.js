export function requireAuth(req, res, next) {
  if (!req.session?.user) {
    return res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
  }
  if (!req.session.user.active) {
    return res.status(403).json({ error: "ACCOUNT_DISABLED" });
  }
  next();
}

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.session?.user) return res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
    if (!roles.includes(req.session.user.role)) return res.status(403).json({ error: "FORBIDDEN" });
    next();
  };
}
