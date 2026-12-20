import mongoose from "mongoose";

const activitySchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
  issue: { type: mongoose.Schema.Types.ObjectId, ref: "Issue", default: null },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: {
    type: String,
    enum: [
      "issue.created", "issue.updated", "issue.status.changed", "issue.assigned", "issue.deleted",
      "project.created", "project.updated", "project.archived",
      "project.member.added", "project.member.removed", "project.member.role.changed"
    ],
    required: true
  },
  message: { type: String, required: true, maxlength: 240 },
  recipients: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }]
}, { timestamps: true });

activitySchema.index({ project: 1, createdAt: -1 });
activitySchema.index({ recipients: 1, createdAt: -1 });

export default mongoose.model("Activity", activitySchema);
