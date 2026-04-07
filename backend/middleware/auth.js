const jwt = require("jsonwebtoken");

function auth(req, res, next) {
  const header = req.headers.authorization;
  const queryToken = req.query.token;

  if (!header && !queryToken) {
    return res.status(401).json({ message: "Access denied. No token provided." });
  }

  // Support "Bearer <token>", raw token in header, or ?token= query param
  let token;
  if (header) {
    token = header.startsWith("Bearer ") ? header.slice(7) : header;
  } else {
    token = queryToken;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid or expired token." });
  }
}

module.exports = auth;
