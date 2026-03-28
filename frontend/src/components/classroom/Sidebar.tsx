import React from 'react';
import { Home, BarChart, Award, AlertTriangle, BookOpen, LayoutDashboard, Calendar, CheckCircle, Book, MessageCircle } from "lucide-react";
import { useAppContext } from "../../context/AppContext";

const Sidebar = () => {
  const { theme, currentPage, setCurrentPage, sidebarOpen } = useAppContext();

  const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", page: "dashboard" },
    { icon: Calendar, label: "Calendar", page: "calendar" },
    { icon: CheckCircle, label: "Coursework", page: "assignments" },
    { icon: Book, label: "Revision", page: "revision" },
    { icon: MessageCircle, label: "Messages", page: "messages" },
    { icon: Home, label: "Productivity", page: "productivity" },
    { icon: BarChart, label: "Scoreboard", page: "scoreboard" },
    { icon: Award, label: "Badges", page: "badges" },
    { icon: AlertTriangle, label: "Penalties", page: "penalties" },
    { icon: BookOpen, label: "Rules", page: "rules" },
  ];

  if (!sidebarOpen) return null;

  return (
    <aside style={{
      position: 'fixed',
      left: 0,
      top: '70px',
      bottom: 0,
      width: '100px',
      background: 'hsl(var(--sidebar-background) / 0.8)',
      backdropFilter: 'blur(16px)',
      boxShadow: `0 8px 32px hsl(var(--primary) / 0.15)`,
      borderRight: `1px solid hsl(var(--border) / 0.3)`,
      padding: '20px 0',
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      zIndex: 999,
      transition: 'all 0.3s ease',
      overflowY: 'auto',
      overflowX: 'hidden'
    }}>
      {menuItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentPage === item.page;
        return (
          <button
            key={item.page}
            onClick={() => setCurrentPage(item.page)}
            style={{
              background: isActive 
                ? 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))'
                : 'transparent',
              border: 'none',
              color: isActive ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))',
              cursor: 'pointer',
              padding: '12px',
              margin: '0 10px',
              borderRadius: '12px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '5px',
              fontSize: '11px',
              transition: 'all 0.2s',
              fontWeight: isActive ? '600' : '400'
            }}
            onMouseEnter={e => {
              if (!isActive) e.currentTarget.style.background = 'hsl(var(--accent) / 0.15)';
            }}
            onMouseLeave={e => {
              if (!isActive) e.currentTarget.style.background = 'transparent';
            }}
          >
            <Icon size={24} />
            <span style={{ transition: 'color 0.2s' }}>{item.label}</span>
          </button>
        );
      })}
    </aside>
  );
};

export default Sidebar;
