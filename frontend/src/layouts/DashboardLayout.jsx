import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FiBookOpen, FiMenu, FiLogOut, FiUser } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({ navItems, panelTitle }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-layout">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <FiBookOpen />
          </div>
          <div className="sidebar-brand">
            <h2>LibraSphere</h2>
            <span>{panelTitle}</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
          <button className="nav-item" onClick={handleLogout} style={{ marginTop: 'auto', color: '#EF4444' }}>
            <FiLogOut />
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <FiMenu size={20} />
            </button>
            <span style={{ fontWeight: 600, fontSize: 15 }}>{panelTitle}</span>
          </div>
          <div className="topbar-right">
            <div className="user-pill">
              <FiUser />
              <span>{user?.name}</span>
              <span className="badge badge-info" style={{ textTransform: 'capitalize' }}>{user?.role}</span>
            </div>
          </div>
        </header>

        <main className="page-container">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
