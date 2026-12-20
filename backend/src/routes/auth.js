import express from "express";
import asyncHandler from "express-async-handler";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

const makeToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const userResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  preferences: user.preferences
});

router.post("/register", asyncHandler(async (req, res) => {
  const { name, email, password } = req.body && typeof req.body === "object" ? req.body : {};
  if (typeof name !== "string" || !name.trim() || typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || typeof password !== "string" || !password) {
    res.status(400); throw new Error("Name, email and password are required");
  }
  if (password.length < 8) {
    res.status(400); throw new Error("Password must be at least 8 characters");
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (await User.findOne({ email: normalizedEmail })) {
    res.status(409); throw new Error("An account with this email already exists");
  }
  const hashed = await bcrypt.hash(password, 12);
  const user = await User.create({ name: name.trim(), email: normalizedEmail, password: hashed });
  res.status(201).json({ token: makeToken(user._id), user: userResponse(user) });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const { email, password } = req.body && typeof req.body === "object" ? req.body : {};
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
    res.status(400); throw new Error("Email and password are required");
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password))) {
    res.status(401); throw new Error("Invalid email or password");
  }
  res.json({ token: makeToken(user._id), user: userResponse(user) });
}));

router.get("/me", protect, (req, res) => {
  res.json({ user: userResponse(req.user) });
});

router.patch("/me", protect, asyncHandler(async (req, res) => {
  const { name, email, currentPassword, newPassword, preferences } = req.body || {};
  const user = await User.findById(req.user._id).select("+password");
  if (!user) {
    res.status(404);
    throw new Error("User no longer exists");
  }
  if (name !== undefined) {
    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60) {
      res.status(400);
      throw new Error("Name must be between 2 and 60 characters");
    }
    user.name = name.trim();
  }
  if (email !== undefined) {
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400);
      throw new Error("A valid email address is required");
    }
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } }).select("_id");
    if (existing) {
      res.status(409);
      throw new Error("An account with this email already exists");
    }
    user.email = normalizedEmail;
  }
  if (preferences !== undefined) {
    if (!preferences || typeof preferences !== "object" || Array.isArray(preferences)) {
      res.status(400);
      throw new Error("Preferences must be an object");
    }
    for (const key of ["notificationsEnabled", "compactMode"]) {
      if (preferences[key] !== undefined && typeof preferences[key] !== "boolean") {
        res.status(400);
        throw new Error(`${key} must be true or false`);
      }
      if (preferences[key] !== undefined) user.preferences[key] = preferences[key];
    }
  }
  if (newPassword !== undefined) {
    if (typeof currentPassword !== "string" || !await bcrypt.compare(currentPassword, user.password)) {
      res.status(400);
      throw new Error("Current password is incorrect");
    }
    if (typeof newPassword !== "string" || newPassword.length < 8) {
      res.status(400);
      throw new Error("New password must be at least 8 characters");
    }
    user.password = await bcrypt.hash(newPassword, 12);
  }
  if (name === undefined && email === undefined && preferences === undefined && newPassword === undefined) {
    res.status(400);
    throw new Error("Provide profile, preferences, or password details to update");
  }
  await user.save();
  res.json({ user: userResponse(user) });
}));

export default router;
