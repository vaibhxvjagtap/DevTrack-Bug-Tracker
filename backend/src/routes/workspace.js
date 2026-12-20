import express from "express";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import Issue from "../models/Issue.js";
import Project from "../models/Project.js";
import { accessibleProjectIds } from "../lib/projectAccess.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

async function visibleIssueMatch(userId) {
  const projectIds = await accessibleProjectIds(userId);
  const visible = [{ createdBy: userId, project: null }];
  if (projectIds.length) visible.push({ project: { $in: projectIds } });
  return { $or: visible };
}

router.get("/reports", protect, asyncHandler(async (req, res) => {
  const match = await visibleIssueMatch(req.user._id);
  const monthlyStart = new Date();
  monthlyStart.setDate(1);
  monthlyStart.setMonth(monthlyStart.getMonth() - 5);
  const [result = { statuses: [], priorities: [], monthly: [] }] = await Issue.aggregate([
    { $match: match },
    {
      $facet: {
        statuses: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        priorities: [{ $group: { _id: "$priority", count: { $sum: 1 } } }],
        monthly: [
          { $match: { createdAt: { $gte: monthlyStart } } },
          { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, count: { $sum: 1 } } },
          { $sort: { _id: 1 } }
        ]
      }
    }
  ]);
  const mapCounts = (entries, keys) => Object.fromEntries(
    keys.map((key) => [key, entries.find((entry) => entry._id === key)?.count || 0])
  );
  const monthlyMap = new Map(result.monthly.map((entry) => [entry._id, entry.count]));
  const monthly = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(monthlyStart.getFullYear(), monthlyStart.getMonth() + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    return {
      month: key,
      label: date.toLocaleString("en", { month: "short" }),
      count: monthlyMap.get(key) || 0
    };
  });
  res.json({
    total: Object.values(mapCounts(result.statuses, ["Open", "In Progress", "Resolved"])).reduce((sum, count) => sum + count, 0),
    statuses: mapCounts(result.statuses, ["Open", "In Progress", "Resolved"]),
    priorities: mapCounts(result.priorities, ["Low", "Medium", "High"]),
    monthly
  });
}));

router.get("/team", protect, asyncHandler(async (req, res) => {
  const projects = await Project.find({
    $or: [{ owner: req.user._id }, { "members.user": req.user._id }]
  }).select("name owner members")
    .populate("owner", "name email")
    .populate("members.user", "name email");
  const roster = new Map();
  const addUser = (user, project, role) => {
    if (!user) return;
    const id = String(user._id);
    if (!roster.has(id)) {
      roster.set(id, { id, name: user.name, email: user.email, projects: [] });
    }
    roster.get(id).projects.push({ id: project._id, name: project.name, role });
  };
  for (const project of projects) {
    addUser(project.owner, project, "owner");
    for (const member of project.members) addUser(member.user, project, member.role);
  }
  res.json({ members: [...roster.values()].sort((a, b) => a.name.localeCompare(b.name)) });
}));

router.get("/activity", protect, asyncHandler(async (req, res) => {
  const projectIds = await accessibleProjectIds(req.user._id);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 50, 1), 100);
  const visibility = [
    { project: null, $or: [{ actor: req.user._id }, { recipients: req.user._id }] }
  ];
  if (projectIds.length) visibility.push({ project: { $in: projectIds } });
  const activities = await Activity.find({ $or: visibility })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("actor", "name email")
    .populate("issue", "title")
    .populate("project", "name");
  res.json({ activities });
}));

router.get("/notifications", protect, asyncHandler(async (req, res) => {
  if (req.user.preferences?.notificationsEnabled === false) {
    return res.json({ notifications: [], unread: 0, enabled: false });
  }
  const query = { recipients: req.user._id };
  if (req.query.unread === "true") query.readBy = { $ne: req.user._id };
  const [notifications, unread] = await Promise.all([
    Activity.find(query).sort({ createdAt: -1 }).limit(100)
      .populate("actor", "name email")
      .populate("issue", "title")
      .populate("project", "name"),
    Activity.countDocuments({ recipients: req.user._id, readBy: { $ne: req.user._id } })
  ]);
  res.json({ notifications, unread, enabled: true });
}));

router.put("/notifications/read-all", protect, asyncHandler(async (req, res) => {
  const result = await Activity.updateMany(
    { recipients: req.user._id, readBy: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id } }
  );
  res.json({ updated: result.modifiedCount });
}));

router.put("/notifications/:id/read", protect, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error("Invalid notification ID");
  }
  const activity = await Activity.findOneAndUpdate(
    { _id: req.params.id, recipients: req.user._id },
    { $addToSet: { readBy: req.user._id } },
    { new: true }
  );
  if (!activity) {
    res.status(404);
    throw new Error("Notification not found");
  }
  res.json({ notification: activity });
}));

export default router;
