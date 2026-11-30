const jwt = require("jsonwebtoken");

module.exports = function requireAdmin(req, res, next) {
  const token = req.cookies.adminToken;
  if (!token) {
    return res.status(401).json({ message: "Please sign in to continue." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.adminId = payload.sub;
    return next();
  } catch (_error) {
    return res.status(401).json({ message: "Your session has expired. Please sign in again." });
  }
};
