import "dotenv/config";
import jwt from "jsonwebtoken";

// No fallback: a guessable default secret would let anyone forge a session.
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("FATAL: JWT_SECRET is not set in backend/.env. Refusing to start.");
  process.exit(1);
}
if (JWT_SECRET.length < 32) {
  console.warn(
    "WARNING: JWT_SECRET is shorter than 32 characters and can be brute-forced. " +
      "Use a long random value (e.g. node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\").",
  );
}

const JWT_ALGORITHM = "HS256";

// Name of the httpOnly cookie that carries the session JWT.
export const SESSION_COOKIE = "token";

// Reads one cookie from the raw Cookie header (no cookie-parser dependency).
export function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    const raw = part.slice(eq + 1).trim();
    try {
      return decodeURIComponent(raw) || null;
    } catch {
      return null;
    }
  }
  return null;
}

// Verifies the session JWT and attaches req.userId / req.userEmail for
// downstream handlers. The token comes from the httpOnly "token" cookie; the
// "Authorization: Bearer <token>" header is still accepted for now (scripts,
// older clients) but the browser app no longer uses it.
export function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const bearer = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
    const token = readCookie(req, SESSION_COOKIE) || bearer;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Pin the algorithm so a token signed any other way is rejected.
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: [JWT_ALGORITHM] });
    if (!payload || typeof payload.sub !== "string" || !payload.sub) {
      throw new Error("Token has no subject");
    }
    req.userId = payload.sub;
    req.userEmail = payload.email;
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session",
    });
  }
}

export { JWT_SECRET, JWT_ALGORITHM };
