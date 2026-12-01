const jwt = require("jsonwebtoken");

module.exports = function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  const bearerToken =
    typeof authHeader === "string" && authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";
  const token = req.cookies.adminToken || bearerToken;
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
