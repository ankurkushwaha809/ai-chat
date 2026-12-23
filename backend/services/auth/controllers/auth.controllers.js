import crypto from "crypto";
import bcrypt from "bcryptjs";
import { getAuth } from "firebase-admin/auth";
import User from "../models/user.model.js";
import Otp from "../models/otp.model.js";
import redis from "../../../shared/redis/redis.js";
import { app } from "../config/firebase.js";
import {
  sendLoginAlertEmail,
  sendPasswordResetOtpEmail,
  sendSignupOtpEmail,
  sendWelcomeEmail
} from "../utils/mailer.js";

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const generateOtp = () => String(crypto.randomInt(100000, 1000000));

const hashOtp = (otp) =>
  crypto.createHash("sha256").update(String(otp)).digest("hex");

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  provider: user.provider
});

const isProd = process.env.NODE_ENV === "production" || process.env.RENDER === "true";

const sessionCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax"
};

const createSession = async (res, user) => {
  const sessionId = crypto.randomUUID();

  await redis.set(
    `session:${sessionId}`,
    JSON.stringify({
      userId: user._id,
      email: user.email,
      avatar: user.avatar,
      name: user.name
    }),
    "EX",
    SESSION_TTL_SECONDS
  );

  res.cookie("session", sessionId, {
    ...sessionCookieOptions,
    maxAge: SESSION_TTL_SECONDS * 1000
  });
};

export const login = async (req, res) => {
  try {
    if (!app) {
      return res.status(503).json({
        message: "Firebase auth is not configured on this server."
      });
    }

    const { token } = req.body;
    const decoded = await getAuth(app).verifyIdToken(token);

    const normalizedEmail = decoded.email?.trim().toLowerCase();

    let user = await User.findOne({
      firebaseUid: decoded.uid
    });

    if (!user && normalizedEmail) {
      user = await User.findOne({ email: normalizedEmail });
      if (user) {
        user.firebaseUid = decoded.uid;
        if (!user.avatar && decoded.picture) {
          user.avatar = decoded.picture;
        }
        user.isVerified = true;
        await user.save();
      }
    }

    if (!user) {
      user = await User.create({
        firebaseUid: decoded.uid,
        email: normalizedEmail || decoded.email,
        name: decoded.name,
        avatar: decoded.picture,
        provider: decoded.firebase?.sign_in_provider || "google.com",
        isVerified: true
      });
    }

    await createSession(res, user);

    sendLoginAlertEmail(user.email, user.name).catch((err) =>
      console.warn("Login alert email failed:", err.message)
    );

    return res.json({
      success: true,
      user: sanitizeUser(user)
    });
  } catch (error) {
    return res.status(401).json({
      message: error.message
    });
  }
};

export const emailLogin = async (req, res) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const user = await User.findOne({ email }).select("+password");

    if (!user || !user.password) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    await createSession(res, user);

    sendLoginAlertEmail(user.email, user.name).catch((err) =>
      console.warn("Login alert email failed:", err.message)
    );

    return res.json({
      success: true,
      user: sanitizeUser(user)
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Unable to sign in right now."
    });
  }
};

export const signupRequestOtp = async (req, res) => {
  try {
    const name = req.body.name.trim();
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists. Please log in."
      });
    }

    const otp = generateOtp();
    const passwordHash = await bcrypt.hash(password, 10);

    await Otp.deleteMany({ email, purpose: "signup" });
    await Otp.create({
      email,
      otpHash: hashOtp(otp),
      purpose: "signup",
      pendingName: name,
      pendingPasswordHash: passwordHash,
      expiresAt: new Date(Date.now() + OTP_TTL_MS)
    });

    const mailResult = await sendSignupOtpEmail(email, name, otp);

    return res.json({
      success: true,
      message: mailResult.sent
        ? "A 6-digit verification OTP has been sent to your email."
        : "OTP generated (SMTP not configured on server — check auth logs)."
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to send verification OTP."
    });
  }
};

export const signupVerifyOtp = async (req, res) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const otp = req.body.otp.trim();

    const record = await Otp.findOne({
      email,
      purpose: "signup",
      expiresAt: { $gt: new Date() }
    });

    if (!record || record.otpHash !== hashOtp(otp)) {
      return res.status(400).json({
        message: "Invalid or expired OTP. Please try again."
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      await Otp.deleteMany({ email, purpose: "signup" });
      return res.status(409).json({
        message: "Account already exists. Please log in."
      });
    }

    const user = await User.create({
      name: record.pendingName,
      email,
      password: record.pendingPasswordHash,
      provider: "local",
      isVerified: true
    });

    await Otp.deleteMany({ email, purpose: "signup" });
    await createSession(res, user);

    sendWelcomeEmail(user.email, user.name).catch((err) =>
      console.warn("Welcome email failed:", err.message)
    );

    return res.status(201).json({
      success: true,
      user: sanitizeUser(user)
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "OTP verification failed."
    });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const email = req.body.email.trim().toLowerCase();

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        message: "No account found with this email address."
      });
    }

    const otp = generateOtp();

    await Otp.deleteMany({ email, purpose: "reset" });
    await Otp.create({
      email,
      otpHash: hashOtp(otp),
      purpose: "reset",
      expiresAt: new Date(Date.now() + OTP_TTL_MS)
    });

    const mailResult = await sendPasswordResetOtpEmail(email, user.name, otp);

    return res.json({
      success: true,
      message: mailResult.sent
        ? "A 6-digit password reset OTP has been sent to your email."
        : "Reset OTP generated (SMTP not configured on server — check auth logs)."
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to send password reset OTP."
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const otp = req.body.otp.trim();
    const { newPassword } = req.body;

    const record = await Otp.findOne({
      email,
      purpose: "reset",
      expiresAt: { $gt: new Date() }
    });

    if (!record || record.otpHash !== hashOtp(otp)) {
      return res.status(400).json({
        message: "Invalid or expired OTP. Please try again."
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        message: "Account not found."
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.isVerified = true;
    await user.save();

    await Otp.deleteMany({ email, purpose: "reset" });

    return res.json({
      success: true,
      message: "Password reset successfully. Please log in with your new password."
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to reset password."
    });
  }
};

export const logout = async (req, res) => {
  try {
    const sessionId = req.cookies?.session;

    if (sessionId) {
      await redis.del(`session:${sessionId}`);
    }

    res.clearCookie("session", sessionCookieOptions);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const getSessionFromCookie = async (req) => {
  const sessionId = req.cookies?.session;
  if (!sessionId) return null;
  const raw = await redis.get(`session:${sessionId}`);
  if (!raw) return null;
  return { sessionId, data: JSON.parse(raw) };
};

export const updateName = async (req, res) => {
  try {
    const session = await getSessionFromCookie(req);
    if (!session) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const name = req.body.name.trim();
    const user = await User.findByIdAndUpdate(
      session.data.userId,
      { name },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await redis.set(
      `session:${session.sessionId}`,
      JSON.stringify({ ...session.data, name: user.name }),
      "EX",
      SESSION_TTL_SECONDS
    );

    return res.json({
      success: true,
      message: "Name updated successfully.",
      user: sanitizeUser(user)
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const session = await getSessionFromCookie(req);
    if (!session) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(session.data.userId).select("+password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.password) {
      if (!currentPassword) {
        return res.status(400).json({
          message: "Please enter your current password."
        });
      }
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(401).json({
          message: "Current password is incorrect."
        });
      }
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.json({
      success: true,
      message: "Password updated successfully."
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteAccount = async (req, res) => {
  try {
    const session = await getSessionFromCookie(req);
    if (!session) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    await User.findByIdAndDelete(session.data.userId);
    await redis.del(`session:${session.sessionId}`);

    res.clearCookie("session", sessionCookieOptions);

    return res.json({
      success: true,
      message: "Account deleted successfully."
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
