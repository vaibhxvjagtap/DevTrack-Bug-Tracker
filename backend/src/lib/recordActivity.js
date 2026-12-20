import Activity from "../models/Activity.js";

export function recordActivity({ project = null, issue = null, actor, type, message, recipients = [] }) {
  return Activity.create({ project, issue, actor, type, message, recipients });
}
