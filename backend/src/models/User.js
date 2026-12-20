import mongoose from "mongoose";

const preferencesSchema = new mongoose.Schema({
  notificationsEnabled: { type: Boolean, default: true },
  compactMode: { type: Boolean, default: false }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  preferences: { type: preferencesSchema, default: () => ({}) }
}, { timestamps: true });

export default mongoose.model("User", userSchema);
