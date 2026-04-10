import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAppContext } from '../../context/AppContext';
import { getLevelFromXP } from '../../lib/xpUtils';
import { Bell, Moon, Sun, Search, Menu, User, Settings, LogOut, Users, ChevronDown, Palette } from 'lucide-react';
import AccountSwitcher from './AccountSwitcher';

const Header = () => {
  const { currentUser, logout, isDemoMode, exitDemoMode } = useAuth();
  const { theme, palette, setPalette, toggleTheme, notifications, setSidebarOpen, sidebarOpen } = useAppContext();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showPalettes, setShowPalettes] = useState(false);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const notificationRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfile(false);
      }
      if (paletteRef.current && !paletteRef.current.contains(event.target as Node)) {
        setShowPalettes(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => n.unread).length;

  // Provide fallbacks if currentUser is undefined during logout
  const userLevel = currentUser ? getLevelFromXP(currentUser.xp) : 1;
  const userAvatar = currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : "S";
  const userName = currentUser ? currentUser.name : "Student";
  const userXP = currentUser ? currentUser.xp.toLocaleString() : 0;

  return (
    <header style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: '70px',
      background: 'hsl(var(--background) / 0.85)',
      backdropFilter: 'blur(20px)',
      borderBottom: `1px solid hsl(var(--border) / 0.3)`,
      display: 'flex',
      alignItems: 'center',
      padding: '0 20px',
      gap: '20px',
      zIndex: 1000,
      boxShadow: '0 4px 20px hsl(var(--primary) / 0.1)'
    }}>
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'hsl(var(--foreground))',
          cursor: 'pointer',
          padding: '8px',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          transition: 'all 0.2s'
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'hsl(var(--primary) / 0.15)'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        <Menu size={24} />
      </button>

      <h1 style={{
        fontSize: '28px',
        fontWeight: '900',
        background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        margin: 0
      }}>
        Classroom+
      </h1>

      <div style={{ flex: 1, maxWidth: '500px', position: 'relative' }}>
        <Search size={20} style={{
          position: 'absolute',
          left: '15px',
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'hsl(var(--muted-foreground))'
        }} />
        <input
          type="text"
          placeholder="Search tasks, events, or resources..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '12px 15px 12px 45px',
            borderRadius: '12px',
            border: `1px solid hsl(var(--border) / 0.5)`,
            background: 'hsl(var(--card) / 0.8)',
            color: 'hsl(var(--foreground))',
            fontSize: '14px',
            outline: 'none',
            transition: 'all 0.2s',
            fontWeight: '600'
          }}
        />
      </div>

      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '15px' }}>
        <button
          onClick={toggleTheme}
          style={{
            background: 'hsl(var(--muted) / 0.5)',
            border: 'none',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'hsl(var(--primary))',
            transition: 'all 0.2s'
          }}
          onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
        >
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        </button>

        <div ref={paletteRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setShowPalettes(!showPalettes)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 15px',
              background: 'hsl(var(--card) / 0.8)',
              borderRadius: '20px',
              border: `1px solid hsl(var(--border) / 0.3)`,
              cursor: 'pointer',
              transition: 'all 0.2s',
              color: 'hsl(var(--foreground))',
              fontWeight: '600',
              fontSize: '13px'
            }}
          >
            <div style={{
              width: '14px',
              height: '14px',
              borderRadius: '50%',
            background: [
                { id: 'bloodmoon', color: '#af0000' },
                { id: 'solarflare', color: '#ff4500' },
                { id: 'midas', color: '#ffbf00' },
                { id: 'enchanted', color: '#008b8b' },
                { id: 'phantom', color: '#31511e' },
                { id: 'abyssal', color: '#007ba7' },
                { id: 'celestial', color: '#002366' },
                { id: 'cyber', color: '#4b0082' },
                { id: 'amethyst', color: '#9966cc' },
                { id: 'sakura', color: '#ffb7c5' },
                { id: 'obsidian', color: '#1a1a1b' },
                { id: 'platinum', color: '#c0c0c0' },
              ].find(p => p.id === palette)?.color || 'hsl(var(--primary))',
              boxShadow: '0 0 8px hsl(var(--primary) / 0.3)'
            }} />
            <span className="hidden md:block">
              {[
                { id: 'bloodmoon', name: 'Blood Moon' },
                { id: 'solarflare', name: 'Solar Flare' },
                { id: 'midas', name: 'Midas Touch' },
                { id: 'enchanted', name: 'Enchanted Grove' },
                { id: 'phantom', name: 'Phantom Woods' },
                { id: 'abyssal', name: 'Abyssal Azure' },
                { id: 'celestial', name: 'Celestial Void' },
                { id: 'cyber', name: 'Cyber Neon' },
                { id: 'amethyst', name: 'Amethyst Aura' },
                { id: 'sakura', name: 'Sakura Petal' },
                { id: 'obsidian', name: 'Obsidian Slate' },
                { id: 'platinum', name: 'Platinum Luxe' },
              ].find(p => p.id === palette)?.name || 'Theme'}
            </span>
            <ChevronDown size={14} style={{ transform: showPalettes ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
          </button>
...
          {showPalettes && (
            <div style={{
              position: 'absolute',
              top: '45px',
              right: 0,
              width: '210px',
              background: 'hsl(var(--card))',
              borderRadius: '12px',
              border: `1px solid hsl(var(--border) / 0.5)`,
              boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
              padding: '8px',
              zIndex: 1100,
              display: 'grid',
              gridTemplateColumns: '1fr',
              gap: '2px',
              maxHeight: '400px',
              overflowY: 'auto'
            }}>
              {[
                { id: 'bloodmoon', color: '#af0000', name: 'Blood Moon' },
                { id: 'solarflare', color: '#ff4500', name: 'Solar Flare' },
                { id: 'midas', color: '#ffbf00', name: 'Midas Touch' },
                { id: 'enchanted', color: '#008b8b', name: 'Enchanted Grove' },
                { id: 'phantom', color: '#31511e', name: 'Phantom Woods' },
                { id: 'abyssal', color: '#007ba7', name: 'Abyssal Azure' },
                { id: 'celestial', color: '#002366', name: 'Celestial Void' },
                { id: 'cyber', color: '#4b0082', name: 'Cyber Neon' },
                { id: 'amethyst', color: '#9966cc', name: 'Amethyst Aura' },
                { id: 'sakura', color: '#ffb7c5', name: 'Sakura Petal' },
                { id: 'obsidian', color: '#1a1a1b', name: 'Obsidian Slate' },
                { id: 'platinum', color: '#c0c0c0', name: 'Platinum Luxe' },
              ].map(p => (
                <button
                  key={p.id}
                  onClick={() => { setPalette(p.id); setShowPalettes(false); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    background: palette === p.id ? 'hsl(var(--primary) / 0.1)' : 'transparent',
                    color: palette === p.id ? 'hsl(var(--primary))' : 'hsl(var(--foreground))',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    width: '100%',
                    textAlign: 'left',
                    fontWeight: palette === p.id ? '700' : '500',
                    fontSize: '13px'
                  }}
                  onMouseEnter={e => {
                    if (palette !== p.id) e.currentTarget.style.background = 'hsl(var(--muted) / 0.5)';
                  }}
                  onMouseLeave={e => {
                    if (palette !== p.id) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <div style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    background: p.color,
                    border: palette === p.id ? '2px solid hsl(var(--foreground))' : 'none',
                    flexShrink: 0
                  }} />
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
                </button>
              ))}
            </div>
          )}

        </div>

        <div ref={notificationRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            style={{
              background: theme === 'light' ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)',
              border: 'none',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'hsl(var(--foreground))',
              position: 'relative',
              transition: 'all 0.2s'
            }}
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-2px',
                right: '-2px',
                background: 'hsl(var(--destructive))',
                color: 'hsl(var(--destructive-foreground))',
                borderRadius: '50%',
                width: '18px',
                height: '18px',
                fontSize: '11px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '600'
              }}>
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div style={{
              position: 'absolute',
              top: '50px',
              right: 0,
              width: '320px',
              background: theme === 'light' ? '#fff' : '#1a1a2e',
              borderRadius: '12px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
              padding: '15px',
              maxHeight: '400px',
              overflowY: 'auto'
            }}>
              <h3 style={{ margin: '0 0 15px 0', fontSize: '16px', color: theme === 'light' ? '#1a1a2e' : '#fff' }}>
                Notifications
              </h3>
              {notifications.map(notif => (
                <div key={notif.id} style={{
                  padding: '12px',
                  background: notif.unread
                    ? (theme === 'light' ? 'rgba(0,123,255,0.1)' : 'rgba(0,123,255,0.2)')
                    : 'transparent',
                  borderRadius: '8px',
                  marginBottom: '8px',
                  cursor: 'pointer'
                }}>
                  <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: theme === 'light' ? '#1a1a2e' : '#fff' }}>
                    {notif.text}
                  </p>
                  <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>{notif.time}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div ref={profileRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setShowProfile(!showProfile)}
            style={{
              background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))',
              border: 'none',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'hsl(var(--primary-foreground))',
              fontSize: '20px',
              fontWeight: '800',
              transition: 'all 0.2s',
              boxShadow: '0 4px 12px hsl(var(--primary) / 0.3)'
            }}
            onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            {userAvatar}
          </button>

          {showProfile && (
            <div style={{
              position: 'absolute',
              top: '50px',
              right: 0,
              width: '240px',
              background: theme === 'light' ? '#fff' : '#1a1a2e',
              borderRadius: '12px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
              padding: '10px',
              color: theme === 'light' ? '#1a1a2e' : '#fff'
            }}>
              <div style={{ padding: '15px 10px', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: '10px' }}>
                <div style={{ fontWeight: '600', fontSize: '16px' }}>{userName}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>Level {userLevel} • {userXP} XP</div>
              </div>

              {isDemoMode ? (
                <div
                  onClick={() => { setShowProfile(false); exitDemoMode(); }}
                  style={{ padding: '10px', cursor: 'pointer', borderRadius: '8px', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '10px' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(16,185,129,0.1)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <User size={16} /> Return to My Account
                </div>
              ) : (
                <div
                  onClick={() => { setShowProfile(false); setShowAccountSwitcher(true); }}
                  style={{ padding: '10px', cursor: 'pointer', borderRadius: '8px', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '10px' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(245,158,11,0.1)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <Users size={16} /> View Demo Users
                </div>
              )}

              <div
                onClick={() => { setShowProfile(false); logout(); }}
                style={{ padding: '10px', cursor: 'pointer', borderRadius: '8px', transition: 'all 0.2s', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '10px' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <LogOut size={16} /> Logout
              </div>
            </div>
          )}
        </div>
      </div>

      {showAccountSwitcher && (
        <AccountSwitcher onClose={() => setShowAccountSwitcher(false)} />
      )}
    </header>
  );
};

export default Header;