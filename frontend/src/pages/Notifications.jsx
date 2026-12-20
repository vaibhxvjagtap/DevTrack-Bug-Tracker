import { useEffect, useState } from "react";
import { Bell, CheckCheck, Circle } from "lucide-react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [enabled, setEnabled] = useState(true);
  const [error, setError] = useState("");

  const load = () => api.get("/notifications")
    .then(({ data }) => {
      setNotifications(data.notifications);
      setEnabled(data.enabled);
    })
    .catch((err) => setError(errorMessage(err)));

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const markAllRead = async () => {
    try {
      await api.put("/notifications/read-all");
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  const isRead = (item) => item.readBy.some((reader) => String(reader) === String(user?.id));

  return <div className="page">
    <div className="page-heading"><div><div className="eyebrow">PREFERENCES</div><h1>Notifications</h1><p className="muted">Assignment and status updates that need your attention.</p></div><button className="button secondary" onClick={markAllRead} disabled={!notifications.some((item) => !isRead(item))}><CheckCheck size={16}/> Mark all read</button></div>
    {error && <div className="alert error">{error}</div>}
    {!enabled && <div className="archive-banner">In-app notifications are turned off in Settings.</div>}
    <section className="panel notification-list">
      {notifications.map((item) => {
        const read = isRead(item);
        const content = <><span className={`notification-icon${read ? " read" : ""}`}><Bell size={17}/></span><div className="notification-copy"><b>{item.message}</b><small>{item.project?.name || "Personal workspace"} · {new Date(item.createdAt).toLocaleString()}</small></div>{!read && <Circle size={9} className="unread-dot"/>}</>;
        return <div className={`notification-row${read ? " notification-read" : ""}`} key={item._id}>
          {item.issue?._id ? <Link to={`/issues/${item.issue._id}`} onClick={() => !read && markRead(item._id)}>{content}</Link> : <div className="notification-content">{content}</div>}
          {!read && <button className="text-button" onClick={() => markRead(item._id)}>Mark read</button>}
        </div>;
      })}
      {!notifications.length && <div className="empty-state"><Bell size={25}/><b>You're all caught up</b><span>New assignments and status updates will show here.</span></div>}
    </section>
  </div>;
}
