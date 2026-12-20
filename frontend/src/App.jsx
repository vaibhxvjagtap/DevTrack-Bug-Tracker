import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import Issues from "./pages/Issues";
import NewIssue from "./pages/NewIssue";
import IssueDetails from "./pages/IssueDetails";
import Projects from "./pages/Projects";
import ProjectDetails from "./pages/ProjectDetails";
import TeamMembers from "./pages/TeamMembers";
import Reports from "./pages/Reports";
import ActivityLog from "./pages/ActivityLog";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";

function PublicOnly({children}) {
  const {user,loading}=useAuth();
  if(loading)return <div className="loading-screen">Loading DevTrack…</div>;
  return user?<Navigate to="/" replace/>:children;
}
function AppRoutes(){return <Routes>
  <Route path="/login" element={<PublicOnly><AuthPage mode="login"/></PublicOnly>}/>
  <Route path="/register" element={<PublicOnly><AuthPage mode="register"/></PublicOnly>}/>
  <Route element={<ProtectedRoute><Layout/></ProtectedRoute>}>
    <Route path="/" element={<Dashboard/>}/>
    <Route path="/issues" element={<Issues/>}/>
    <Route path="/my-issues" element={<Issues view="mine"/>}/>
    <Route path="/assigned-to-me" element={<Issues view="assigned"/>}/>
    <Route path="/issues/new" element={<NewIssue/>}/>
    <Route path="/issues/:id" element={<IssueDetails/>}/>
    <Route path="/projects" element={<Projects/>}/>
    <Route path="/projects/:id" element={<ProjectDetails/>}/>
    <Route path="/team" element={<TeamMembers/>}/>
    <Route path="/reports" element={<Reports/>}/>
    <Route path="/activity" element={<ActivityLog/>}/>
    <Route path="/notifications" element={<Notifications/>}/>
    <Route path="/settings" element={<Settings/>}/>
  </Route>
  <Route path="*" element={<Navigate to="/" replace/>}/>
</Routes>}
export default function App(){return <AuthProvider><BrowserRouter><AppRoutes/></BrowserRouter></AuthProvider>}
