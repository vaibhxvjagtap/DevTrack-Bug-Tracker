import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity, BarChart3, Bell, Bug, FolderKanban, LayoutDashboard, ListTodo,
  LogOut, Menu, Settings, UserCheck, UserRound, UsersRound, X
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api, { errorMessage } from "../services/api";

const workspaceLinks = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/issues", label: "All Issues", icon: ListTodo },
  { to: "/my-issues", label: "My Issues", icon: UserRound },
  { to: "/assigned-to-me", label: "Assigned to Me", icon: UserCheck },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/team", label: "Team Members", icon: UsersRound },
  { to: "/reports", label: "Reports & Analytics", icon: BarChart3 },
  { to: "/activity", label: "Activity Log", icon: Activity }
];

const preferenceLinks = [
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/settings", label: "Settings", icon: Settings }
];

function NavigationGroup({ title, links, unread, onNavigate }) {
  return <section className="nav-section">
    <div className="workspace-label">{title}</div>
    <nav>
      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={onNavigate}>
          <Icon size={18} strokeWidth={1.8}/>
          <span>{label}</span>
          {label === "Notifications" && unread > 0 && <span className="nav-badge">{unread > 9 ? "9+" : unread}</span>}
        </NavLink>
      ))}
    </nav>
  </section>;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [notificationError, setNotificationError] = useState("");

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    api.get("/notifications", { params: { unread: true } })
      .then(({ data }) => {
        setUnread(data.unread || 0);
        setNotificationError("");
      })
      .catch((error) => setNotificationError(errorMessage(error)));
  }, [location.pathname]);

  const leave = () => {
    logout();
    navigate("/login");
  };

  return <div className={`app-shell${user?.preferences?.compactMode ? " compact-mode" : ""}`}>
    {mobileOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)}/>}
    <aside className={`sidebar${mobileOpen ? " sidebar-open" : ""}`}>
      <div className="brand">
        <span className="brand-mark"><Bug size={21}/></span>
        <span>devtrack</span>
        <button className="mobile-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={20}/></button>
      </div>
      <div className="sidebar-scroll">
        <NavigationGroup title="WORKSPACE" links={workspaceLinks} unread={unread} onNavigate={() => setMobileOpen(false)}/>
        <NavigationGroup title="PREFERENCES" links={preferenceLinks} unread={unread} onNavigate={() => setMobileOpen(false)}/>
      </div>
      {notificationError && <div className="sidebar-note" title={notificationError}>Notification count unavailable</div>}
      <div className="sidebar-bottom">
        <div className="avatar">{user?.name?.[0]?.toUpperCase()}</div>
        <div className="user-meta"><strong>{user?.name}</strong><span>{user?.email}</span></div>
        <button className="icon-button" title="Log out" aria-label="Log out" onClick={leave}><LogOut size={17}/></button>
      </div>
    </aside>
    <main className="main-area">
      <button className="mobile-menu-toggle" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20}/></button>
      <Outlet/>
    </main>
  </div>;
}
