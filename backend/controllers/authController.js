import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import validator from "validator";
import User from "../models/userModel.js";
import { effectivePlan } from "../lib/plan.js";
import { isAdminEmail } from "../lib/admin.js";
import { JWT_SECRET, JWT_ALGORITHM, SESSION_COOKIE } from "../middleware/requireAuth.js";

const TOKEN_TTL = "7d";
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const BCRYPT_ROUNDS = 12;
// bcrypt only uses the first 72 bytes; a cap also stops huge-password DoS.
const MAX_PASSWORD_LENGTH = 72;

// Compared against when the email is unknown, so login takes the same time
// whether or not the account exists (no user enumeration by timing).
const DUMMY_HASH = bcrypt.hashSync("timing-equalizer-not-a-real-password", BCRYPT_ROUNDS);

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), email: user.email }, JWT_SECRET, {
    expiresIn: TOKEN_TTL,
    algorithm: JWT_ALGORITHM,
  });
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

// Cookie options for the session. httpOnly keeps the JWT away from page
// JavaScript (an XSS can't read it); SameSite=Strict keeps other sites from
// sending it; Secure everywhere except plain-HTTP localhost development.
function sessionCookieOptions(req) {
  return {
    httpOnly: true,
    sameSite: "strict",
    secure: !LOCAL_HOSTS.has(req.hostname),
    path: "/",
  };
}

function setSessionCookie(req, res, user) {
  res.cookie(SESSION_COOKIE, signToken(user), {
    ...sessionCookieOptions(req),
    maxAge: TOKEN_TTL_MS,
  });
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    plan: effectivePlan(user),
    recoveryUsed: Array.isArray(user.recoveryInvoices) ? user.recoveryInvoices.length : 0,
    isAdmin: isAdminEmail(user.email),
  };
}

// POST /api/auth/register
export async function register(req, res) {
  try {
    const { name, email, password } = req.body || {};

    if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
      return res
        .status(400)
        .json({ success: false, message: "Name is required (max 100 characters)" });
    }
    if (typeof email !== "string" || email.length > 254 || !validator.isEmail(email.trim())) {
      return res.status(400).json({ success: false, message: "A valid email is required" });
    }
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > MAX_PASSWORD_LENGTH
    ) {
      return res.status(400).json({
        success: false,
        message: `Password must be 8 to ${MAX_PASSWORD_LENGTH} characters`,
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: "Email already registered" });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
    });

    // The JWT goes only in the httpOnly cookie, never in the JSON body.
    setSessionCookie(req, res, user);
    return res.status(201).json({ success: true, user: publicUser(user) });
  } catch (err) {
    console.error("register error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}

// POST /api/auth/login
export async function login(req, res) {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password ||
      email.length > 254 ||
      password.length > 1024
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    setSessionCookie(req, res, user);
    return res.status(200).json({ success: true, user: publicUser(user) });
  } catch (err) {
    console.error("login error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}

// GET /api/auth/me  (requires auth)
export async function me(req, res) {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.status(200).json({ success: true, user: publicUser(user) });
  } catch (err) {
    console.error("me error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
}

// POST /api/auth/logout  (no auth needed: clearing a missing cookie is fine)
// JWTs are stateless, so this only removes the browser's cookie; a copied
// token stays valid until it expires.
export function logout(req, res) {
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions(req));
  return res.status(200).json({ success: true });
}
