import express from "express";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import Issue from "../models/Issue.js";
import { findAccessibleProject, projectRole, accessibleProjectIds } from "../lib/projectAccess.js";
import { recordActivity } from "../lib/recordActivity.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

const fields = ["title", "description", "priority", "status", "assignedTo"];
const statuses = ["Open", "In Progress", "Resolved"];
const priorities = ["Low", "Medium", "High"];
const populated = (query) => query.populate("assignedTo", "name email").populate("project", "name");

function validateIssue(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Issue details must be an object";
  if (body.priority !== undefined && !priorities.includes(body.priority)) return "Invalid priority";
  if (body.status !== undefined && !statuses.includes(body.status)) return "Invalid status";
  if (body.title !== undefined && (typeof body.title !== "string" || !body.title.trim())) return "Title cannot be empty";
  if (body.description !== undefined && (typeof body.description !== "string" || !body.description.trim())) return "Description cannot be empty";
  if (body.title?.trim().length > 120) return "Title must be 120 characters or fewer";
  if (body.description?.trim().length > 2000) return "Description must be 2000 characters or fewer";
  return null;
}

async function issueVisibility(req) {
  const projectIds = await accessibleProjectIds(req.user._id);
  const visible = [{ createdBy: req.user._id, project: null }];
  if (projectIds.length) visible.push({ project: { $in: projectIds } });
  return { $or: visible };
}

async function validateAssignee(assignedTo, project, creatorId, res) {
  if (assignedTo === undefined || assignedTo === null || assignedTo === "") return null;
  if (typeof assignedTo !== "string" || !mongoose.isValidObjectId(assignedTo)) {
    res.status(400);
    throw new Error("Invalid assignee ID");
  }
  if (project) {
    const isMember = String(project.owner) === assignedTo ||
      project.members.some((member) => String(member.user) === assignedTo);
    if (!isMember) {
      res.status(400);
      throw new Error("Assignees must belong to the selected project");
    }
  } else if (String(creatorId) !== assignedTo) {
    res.status(400);
    throw new Error("Issues outside a project can only be assigned to their creator");
  }
  return assignedTo;
}

router.get("/stats/summary", protect, asyncHandler(async (req, res) => {
  const base = await issueVisibility(req);
  const [total, open, progress, resolved, high] = await Promise.all([
    Issue.countDocuments(base),
    Issue.countDocuments({ $and: [base, { status: "Open" }] }),
    Issue.countDocuments({ $and: [base, { status: "In Progress" }] }),
    Issue.countDocuments({ $and: [base, { status: "Resolved" }] }),
    Issue.countDocuments({ $and: [base, { priority: "High" }] })
  ]);
  res.json({ total, open, inProgress: progress, resolved, highPriority: high });
}));

router.get("/", protect, asyncHandler(async (req, res) => {
  const conditions = [await issueVisibility(req)];
  if (req.query.scope === "mine") conditions.push({ createdBy: req.user._id });
  if (req.query.scope === "assigned") conditions.push({ assignedTo: req.user._id });
  if (req.query.projectId) {
    if (!mongoose.isValidObjectId(req.query.projectId)) {
      res.status(400);
      throw new Error("Invalid project ID");
    }
    const project = await findAccessibleProject(req.query.projectId, req.user._id);
    if (!project) {
      res.status(404);
      throw new Error("Project not found");
    }
    conditions.push({ project: project._id });
  }
  if (statuses.includes(req.query.status)) conditions.push({ status: req.query.status });
  if (priorities.includes(req.query.priority)) conditions.push({ priority: req.query.priority });
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const safe = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    conditions.push({
      $or: [{ title: { $regex: safe, $options: "i" } }, { description: { $regex: safe, $options: "i" } }]
    });
  }
  const issues = await populated(Issue.find({ $and: conditions }).sort({ updatedAt: -1 }).limit(100));
  res.json({ issues });
}));

router.post("/", protect, asyncHandler(async (req, res) => {
  const error = validateIssue(req.body);
  if (error) {
    res.status(400);
    throw new Error(error);
  }
  const { title, description, priority, status, projectId, assignedTo } = req.body;
  let project = null;
  if (projectId) {
    if (!mongoose.isValidObjectId(projectId)) {
      res.status(400);
      throw new Error("Invalid project ID");
    }
    project = await findAccessibleProject(projectId, req.user._id);
    if (!project) {
      res.status(404);
      throw new Error("Project not found");
    }
    if (project.archived) {
      res.status(400);
      throw new Error("Issues cannot be created in an archived project");
    }
  }
  const assignee = await validateAssignee(assignedTo, project, req.user._id, res);
  const issue = await Issue.create({
    title, description, priority, status,
    project: project?._id || null,
    assignedTo: assignee,
    createdBy: req.user._id
  });
  await recordActivity({
    project: project?._id || null, issue: issue._id, actor: req.user._id,
    type: "issue.created", message: `created issue ${issue.title}`
  });
  if (assignee && assignee !== String(req.user._id)) {
    await recordActivity({
      project: project?._id || null, issue: issue._id, actor: req.user._id,
      type: "issue.assigned", message: `assigned ${issue.title} to you`, recipients: [assignee]
    });
  }
  res.status(201).json({ issue: await populated(Issue.findById(issue._id)) });
}));

router.get("/:id", protect, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error("Invalid issue ID");
  }
  const issue = await populated(Issue.findOne({
    $and: [await issueVisibility(req), { _id: req.params.id }]
  }));
  if (!issue) {
    res.status(404);
    throw new Error("Issue not found");
  }
  const project = issue.project ? await findAccessibleProject(issue.project, req.user._id) : null;
  const role = project ? projectRole(project, req.user._id) : null;
  const isOwnerOrAdmin = role === "owner" || role === "admin";
  const isCreator = String(issue.createdBy) === String(req.user._id);
  const isAssignee = String(issue.assignedTo?._id || issue.assignedTo || "") === String(req.user._id);
  res.json({
    issue,
    permissions: {
      canEdit: isOwnerOrAdmin || isCreator,
      canDelete: isOwnerOrAdmin || isCreator,
      canChangeStatus: isOwnerOrAdmin || isCreator || isAssignee
    }
  });
}));

router.put("/:id", protect, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error("Invalid issue ID");
  }
  const error = validateIssue(req.body);
  if (error) {
    res.status(400);
    throw new Error(error);
  }
  const issue = await Issue.findOne({
    $and: [await issueVisibility(req), { _id: req.params.id }]
  });
  if (!issue) {
    res.status(404);
    throw new Error("Issue not found");
  }
  const project = issue.project ? await findAccessibleProject(issue.project, req.user._id) : null;
  const role = project ? projectRole(project, req.user._id) : null;
  const isOwnerOrAdmin = role === "owner" || role === "admin";
  const isCreator = String(issue.createdBy) === String(req.user._id);
  const isAssignee = String(issue.assignedTo || "") === String(req.user._id);
  const updates = Object.fromEntries(fields.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]));
  if (!Object.keys(updates).length) {
    res.status(400);
    throw new Error("No issue fields were provided");
  }
  if (!isOwnerOrAdmin && !isCreator && !(isAssignee && Object.keys(updates).every((key) => key === "status"))) {
    res.status(403);
    throw new Error("You do not have permission to edit this issue");
  }
  if (updates.title !== undefined) updates.title = updates.title.trim();
  if (updates.description !== undefined) updates.description = updates.description.trim();
  if (updates.assignedTo !== undefined) {
    updates.assignedTo = await validateAssignee(updates.assignedTo, project, issue.createdBy, res);
    if (updates.assignedTo === null) updates.assignedTo = null;
  }
  const priorStatus = issue.status;
  const priorAssignee = String(issue.assignedTo || "");
  Object.assign(issue, updates);
  await issue.save();
  const eventProject = issue.project || null;
  const changedFields = Object.keys(updates).filter((key) => key !== "status" && key !== "assignedTo");
  if (changedFields.length) {
    await recordActivity({
      project: eventProject, issue: issue._id, actor: req.user._id,
      type: "issue.updated", message: `updated issue ${issue.title}`
    });
  }
  if (updates.status !== undefined && updates.status !== priorStatus) {
    const recipients = [...new Set([String(issue.createdBy), String(issue.assignedTo || "")])]
      .filter((id) => id && id !== String(req.user._id));
    await recordActivity({
      project: eventProject, issue: issue._id, actor: req.user._id,
      type: "issue.status.changed", message: `changed ${issue.title} to ${issue.status}`,
      recipients
    });
  }
  const nextAssignee = String(issue.assignedTo || "");
  if (updates.assignedTo !== undefined && nextAssignee !== priorAssignee && nextAssignee && nextAssignee !== String(req.user._id)) {
    await recordActivity({
      project: eventProject, issue: issue._id, actor: req.user._id,
      type: "issue.assigned", message: `assigned ${issue.title} to you`, recipients: [nextAssignee]
    });
  }
  res.json({ issue: await populated(Issue.findById(issue._id)) });
}));

router.delete("/:id", protect, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error("Invalid issue ID");
  }
  const issue = await Issue.findOne({
    $and: [await issueVisibility(req), { _id: req.params.id }]
  });
  if (!issue) {
    res.status(404);
    throw new Error("Issue not found");
  }
  const project = issue.project ? await findAccessibleProject(issue.project, req.user._id) : null;
  const role = project ? projectRole(project, req.user._id) : null;
  if (String(issue.createdBy) !== String(req.user._id) && role !== "owner" && role !== "admin") {
    res.status(403);
    throw new Error("Only the issue creator or a project admin can delete this issue");
  }
  await recordActivity({
    project: issue.project || null, issue: issue._id, actor: req.user._id,
    type: "issue.deleted", message: `deleted issue ${issue.title}`
  });
  await Issue.deleteOne({ _id: issue._id });
  await Activity.deleteMany({ issue: issue._id, type: { $ne: "issue.deleted" } });
  res.json({ message: "Issue deleted successfully" });
}));

export default router;
