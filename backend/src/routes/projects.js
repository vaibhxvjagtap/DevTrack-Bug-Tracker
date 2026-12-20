import express from "express";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import User from "../models/User.js";
import Issue from "../models/Issue.js";
import Project from "../models/Project.js";
import Activity from "../models/Activity.js";
import { recordActivity } from "../lib/recordActivity.js";
import { findAccessibleProject, projectRole } from "../lib/projectAccess.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

const populated = (query) => query
  .populate("owner", "name email")
  .populate("members.user", "name email");

function requireProjectId(id, res) {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400);
    throw new Error("Invalid project ID");
  }
}

function canManageMembers(project, userId) {
  const role = projectRole(project, userId);
  return role === "owner" || role === "admin";
}

router.get("/", protect, asyncHandler(async (req, res) => {
  const projects = await populated(Project.find({
    $or: [{ owner: req.user._id }, { "members.user": req.user._id }]
  }).sort({ updatedAt: -1 }));
  res.json({ projects });
}));

router.post("/", protect, asyncHandler(async (req, res) => {
  const { name, description = "" } = req.body || {};
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
    res.status(400);
    throw new Error("Project name must be between 2 and 80 characters");
  }
  if (typeof description !== "string" || description.length > 1000) {
    res.status(400);
    throw new Error("Project description must be 1000 characters or fewer");
  }
  const project = await Project.create({ name: name.trim(), description: description.trim(), owner: req.user._id });
  await recordActivity({
    project: project._id,
    actor: req.user._id,
    type: "project.created",
    message: `created project ${project.name}`
  });
  res.status(201).json({ project: await populated(Project.findById(project._id)) });
}));

router.get("/:id", protect, asyncHandler(async (req, res) => {
  requireProjectId(req.params.id, res);
  const project = await findAccessibleProject(req.params.id, req.user._id);
  if (!project) {
    res.status(404);
    throw new Error("Project not found");
  }
  res.json({
    project: await populated(Project.findById(project._id)),
    role: projectRole(project, req.user._id)
  });
}));

router.put("/:id", protect, asyncHandler(async (req, res) => {
  requireProjectId(req.params.id, res);
  const project = await findAccessibleProject(req.params.id, req.user._id);
  if (!project) {
    res.status(404);
    throw new Error("Project not found");
  }
  if (!canManageMembers(project, req.user._id)) {
    res.status(403);
    throw new Error("Only project owners and admins can edit project details");
  }
  const { name, description } = req.body || {};
  if (name !== undefined) {
    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
      res.status(400);
      throw new Error("Project name must be between 2 and 80 characters");
    }
    project.name = name.trim();
  }
  if (description !== undefined) {
    if (typeof description !== "string" || description.length > 1000) {
      res.status(400);
      throw new Error("Project description must be 1000 characters or fewer");
    }
    project.description = description.trim();
  }
  if (name === undefined && description === undefined) {
    res.status(400);
    throw new Error("Provide a project name or description to update");
  }
  await project.save();
  await recordActivity({
    project: project._id, actor: req.user._id, type: "project.updated",
    message: `updated project ${project.name}`
  });
  res.json({ project: await populated(Project.findById(project._id)) });
}));

router.patch("/:id/archive", protect, asyncHandler(async (req, res) => {
  requireProjectId(req.params.id, res);
  const project = await findAccessibleProject(req.params.id, req.user._id);
  if (!project) {
    res.status(404);
    throw new Error("Project not found");
  }
  if (projectRole(project, req.user._id) !== "owner") {
    res.status(403);
    throw new Error("Only the project owner can archive or restore a project");
  }
  if (typeof req.body?.archived !== "boolean") {
    res.status(400);
    throw new Error("Archived must be true or false");
  }
  project.archived = req.body.archived;
  await project.save();
  await recordActivity({
    project: project._id, actor: req.user._id,
    type: project.archived ? "project.archived" : "project.updated",
    message: `${project.archived ? "archived" : "restored"} project ${project.name}`
  });
  res.json({ project: await populated(Project.findById(project._id)) });
}));

router.post("/:id/members", protect, asyncHandler(async (req, res) => {
  requireProjectId(req.params.id, res);
  const project = await findAccessibleProject(req.params.id, req.user._id);
  if (!project) {
    res.status(404);
    throw new Error("Project not found");
  }
  if (!canManageMembers(project, req.user._id)) {
    res.status(403);
    throw new Error("Only project owners and admins can manage members");
  }
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const role = req.body?.role || "member";
  if (!email || !["admin", "member"].includes(role)) {
    res.status(400);
    throw new Error("A valid member email and role are required");
  }
  if (role === "admin" && projectRole(project, req.user._id) !== "owner") {
    res.status(403);
    throw new Error("Only the project owner can grant admin access");
  }
  const user = await User.findOne({ email }).select("_id name email");
  if (!user) {
    res.status(404);
    throw new Error("No registered user has that email address");
  }
  if (String(user._id) === String(project.owner)) {
    res.status(400);
    throw new Error("The project owner is already a member");
  }
  if (project.members.some((member) => String(member.user) === String(user._id))) {
    res.status(409);
    throw new Error("That user is already a project member");
  }
  project.members.push({ user: user._id, role });
  await project.save();
  await recordActivity({
    project: project._id, actor: req.user._id, type: "project.member.added",
    message: `added ${user.name} to ${project.name}`,
    recipients: [user._id]
  });
  res.status(201).json({ project: await populated(Project.findById(project._id)) });
}));

router.patch("/:id/members/:userId", protect, asyncHandler(async (req, res) => {
  requireProjectId(req.params.id, res);
  if (!mongoose.isValidObjectId(req.params.userId)) {
    res.status(400);
    throw new Error("Invalid member ID");
  }
  const project = await findAccessibleProject(req.params.id, req.user._id);
  if (!project) {
    res.status(404);
    throw new Error("Project not found");
  }
  if (projectRole(project, req.user._id) !== "owner") {
    res.status(403);
    throw new Error("Only the project owner can change member roles");
  }
  if (!["admin", "member"].includes(req.body?.role)) {
    res.status(400);
    throw new Error("Role must be admin or member");
  }
  const member = project.members.find((entry) => String(entry.user) === req.params.userId);
  if (!member) {
    res.status(404);
    throw new Error("Project member not found");
  }
  const previousRole = member.role;
  member.role = req.body.role;
  await project.save();
  if (previousRole !== member.role) {
    const user = await User.findById(member.user).select("name");
    await recordActivity({
      project: project._id, actor: req.user._id, type: "project.member.role.changed",
      message: `changed ${user?.name || "a member"}'s role to ${member.role}`
    });
  }
  res.json({ project: await populated(Project.findById(project._id)) });
}));

router.delete("/:id/members/:userId", protect, asyncHandler(async (req, res) => {
  requireProjectId(req.params.id, res);
  if (!mongoose.isValidObjectId(req.params.userId)) {
    res.status(400);
    throw new Error("Invalid member ID");
  }
  const project = await findAccessibleProject(req.params.id, req.user._id);
  if (!project) {
    res.status(404);
    throw new Error("Project not found");
  }
  const actorRole = projectRole(project, req.user._id);
  if (actorRole !== "owner" && actorRole !== "admin") {
    res.status(403);
    throw new Error("Only project owners and admins can remove members");
  }
  const memberIndex = project.members.findIndex((entry) => String(entry.user) === req.params.userId);
  if (memberIndex < 0) {
    res.status(404);
    throw new Error("Project member not found");
  }
  const member = project.members[memberIndex];
  if (actorRole === "admin" && member.role === "admin") {
    res.status(403);
    throw new Error("Admins cannot remove another admin");
  }
  const removedUser = await User.findById(member.user).select("name");
  project.members.splice(memberIndex, 1);
  await project.save();
  await Issue.updateMany({ project: project._id, assignedTo: member.user }, { $unset: { assignedTo: 1 } });
  await Activity.updateMany({ project: project._id }, { $pull: { recipients: member.user, readBy: member.user } });
  await recordActivity({
    project: project._id, actor: req.user._id, type: "project.member.removed",
    message: `removed ${removedUser?.name || "a member"} from ${project.name}`
  });
  res.json({ project: await populated(Project.findById(project._id)) });
}));

export default router;
