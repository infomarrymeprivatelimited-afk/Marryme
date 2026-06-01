import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { isLoggedIn, logout } from "./adminApi";
import "./admin.css";

/**
 * Shell for every /admin page: sidebar + content area.
 * Acts as the auth guard — if there is no token, redirect to login.
 */
export default function AdminLayout() {
  const navigate = useNavigate();

  if (!isLoggedIn()) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="admin-root">
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <div className="admin-brand">Marry<span>Me</span> Admin</div>
          <nav className="admin-nav">
            <NavLink to="/admin" end>Dashboard</NavLink>
            <NavLink to="/admin/profiles">Profiles</NavLink>
            <NavLink to="/admin/users">Users</NavLink>
          </nav>
          <button className="admin-logout" onClick={handleLogout}>Log out</button>
        </aside>
        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
