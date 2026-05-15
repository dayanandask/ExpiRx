import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Sidebar = ({ role = 'Pharmacist' }) => {
  const location = useLocation();
  
  const menuItems = {
    Pharmacist: [
      { icon: '📊', label: 'Dashboard', path: '/' },
      { icon: '📦', label: 'Inventory', path: '/inventory' },
      { icon: '⏰', label: 'Expiry Alerts', path: '/alerts' },
      { icon: '📉', label: 'Dead Stock', path: '/dead-stock' },
      { icon: '🏪', label: 'Marketplace', path: '/marketplace' },
      { icon: '📄', label: 'Reports', path: '/reports' },
      { icon: '⚙️', label: 'Settings', path: '/settings' },
    ],
    Admin: [
      { icon: '📈', label: 'Overview', path: '/admin' },
      { icon: '🏥', label: 'Pharmacies', path: '/admin/pharmacies' },
      { icon: '🤝', label: 'Marketplace', path: '/admin/marketplace' },
      { icon: '⚖️', label: 'Compliance', path: '/admin/compliance' },
      { icon: '📊', label: 'Analytics', path: '/admin/analytics' },
      { icon: '👥', label: 'Users', path: '/admin/users' },
    ]
  };

  const items = menuItems[role] || menuItems.Pharmacist;

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="logo-icon">💊</span>
        <div className="brand-text">
          <h2>ExpiRx</h2>
          <p>{role} Panel</p>
        </div>
      </div>
      
      <nav className="nav-menu">
        {items.map((item, index) => (
          <Link key={index} to={item.path} style={{ textDecoration: 'none' }}>
            <div className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}>
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </div>
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-profile">
          <div className="avatar">RS</div>
          <div className="user-info">
            <span className="user-name">Ravi Sharma</span>
            <span className="user-status">Online</span>
          </div>
        </div>
      </div>

      <style jsx>{`
        .sidebar {
          width: 280px;
          height: 100vh;
          background: var(--bg-sidebar);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          padding: 2rem 0;
          position: fixed;
          left: 0;
          top: 0;
        }

        .brand {
          padding: 0 2rem;
          margin-bottom: 3rem;
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .logo-icon {
          font-size: 2rem;
        }

        .brand h2 {
          font-size: 1.5rem;
          letter-spacing: -0.5px;
        }

        .brand p {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .nav-menu {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          padding: 0 1rem;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.75rem 1rem;
          border-radius: 12px;
          color: var(--text-muted);
          cursor: pointer;
          transition: var(--transition);
        }

        .nav-item:hover {
          background: var(--glass);
          color: var(--text-main);
        }

        .nav-item.active {
          background: rgba(16, 185, 129, 0.1);
          color: var(--primary);
        }

        .nav-icon {
          font-size: 1.25rem;
        }

        .nav-label {
          font-weight: 500;
        }

        .sidebar-footer {
          padding: 2rem;
          border-top: 1px solid var(--border);
        }

        .user-profile {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .avatar {
          width: 40px;
          height: 40px;
          background: var(--primary);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          color: white;
        }

        .user-name {
          display: block;
          font-size: 0.875rem;
          font-weight: 600;
        }

        .user-status {
          font-size: 0.75rem;
          color: var(--primary);
        }
      `}</style>
    </aside>
  );
};

export default Sidebar;
