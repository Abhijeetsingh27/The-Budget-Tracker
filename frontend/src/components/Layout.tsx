import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, List, MessageSquare } from 'lucide-react';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, id: 'nav-dashboard' },
  { to: '/transactions', label: 'Transactions', icon: List, id: 'nav-transactions' },
  { to: '/chat', label: 'Chat', icon: MessageSquare, id: 'nav-chat' },
];

export default function Layout() {
  const loc = useLocation();

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">💰</div>
          <div>
            <div className="sidebar-logo-text">BudgetBot</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--color-text-dim)' }}>WhatsApp Tracker</div>
          </div>
        </div>

        <ul className="nav-list">
          {NAV.map(({ to, label, icon: Icon, id }) => (
            <li key={to} className="nav-item">
              <NavLink
                id={id}
                to={to}
                className={loc.pathname === to ? 'active' : ''}
                end={to === '/'}
              >
                <Icon size={17} />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div style={{ marginTop: 'auto', paddingTop: 'var(--space-lg)', borderTop: '1px solid var(--color-border)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-dim)', lineHeight: 1.5 }}>
            <div style={{ marginBottom: 4 }}>🟢 Backend: port 3001</div>
            <div>🌐 Frontend: port 5173</div>
          </div>
        </div>
      </nav>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
