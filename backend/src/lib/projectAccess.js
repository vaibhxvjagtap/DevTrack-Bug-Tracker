import Project from "../models/Project.js";

export async function accessibleProjectIds(userId) {
  const projects = await Project.find({
    $or: [{ owner: userId }, { "members.user": userId }]
  }).select("_id");
  return projects.map((project) => project._id);
}

export function projectRole(project, userId) {
  if (String(project.owner) === String(userId)) return "owner";
  return project.members.find((member) => String(member.user) === String(userId))?.role || null;
}

export async function findAccessibleProject(projectId, userId) {
  return Project.findOne({
    _id: projectId,
    $or: [{ owner: userId }, { "members.user": userId }]
  });
}
