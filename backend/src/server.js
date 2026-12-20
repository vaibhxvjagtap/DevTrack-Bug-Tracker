import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import issueRoutes from "./routes/issues.js";
import projectRoutes from "./routes/projects.js";
import workspaceRoutes from "./routes/workspace.js";
import { notFound, errorHandler } from "./middleware/errors.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (req, res) => res.json({ status: "ok", service: "DevTrack API" }));
app.use("/api/auth", authRoutes);
app.use("/api/issues", issueRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api", workspaceRoutes);
app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;
connectDB().then(() => app.listen(port, () => console.log(`API running on http://localhost:${port}`)))
  .catch((error) => { console.error("Startup failed:", error.message); process.exit(1); });
