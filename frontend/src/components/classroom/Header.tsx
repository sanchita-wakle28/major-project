import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAppContext } from '../../context/AppContext';
import { getLevelFromXP } from '../../lib/xpUtils';
import { formatDistanceToNow } from 'date-fns';
import { Bell, Moon, Sun, Search, Menu, User, Settings, LogOut, Users, ChevronDown, Palette, Edit3, Trash2, CheckCircle } from 'lucide-react';
import AccountSwitcher from './AccountSwitcher';

const Header = () => {
  const { currentUser, logout, isDemoMode, exitDemoMode } = useAuth();
  const { theme, palette, setPalette, toggleTheme, notifications, markNotificationAsRead, clearNotifications, setSidebarOpen, sidebarOpen, setSelectedUser } = useAppContext();

  const userLevel = currentUser ? getLevelFromXP(currentUser.xp) : 1;
  const userAvatar = currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : "S";
  const userName = currentUser ? currentUser.name : "Student";
  const userXP = currentUser ? currentUser.xp.toLocaleString() : 0;

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showPalettes, setShowPalettes] = useState(false);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState('');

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

  const handleUsernameChange = async () => {
    if (!newUsername.trim() || newUsername === userName) {
      setIsEditingUsername(false);
      return;
    }

    try {
      const { setUsernameOnBackend } = await import('../../services/backendApi');
      const result = await setUsernameOnBackend(newUsername);
      
      if (result.success) {
        window.location.reload(); 
      } else {
        alert(result.error || "Failed to update username");
      }
    } catch (err) {
      console.error("Username update failed", err);
    }
    setIsEditingUsername(false);
  };

  const changeCount = currentUser?.usernameChangeCount || 0;
  const studyStreak = currentUser?.streaks?.study || 0;
  const dailyStreak = currentUser?.streaks?.daily || 0;
  const canChange = changeCount === 0 || (studyStreak >= 7 && dailyStreak >= 30);  return (
    <header style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: '70px',
      background: 'color-mix(in srgb, var(--background), transparent 15%)',
      backdropFilter: 'blur(20px)',
      borderBottom: `1px solid color-mix(in srgb, var(--border), transparent 70%)`,
      display: 'flex',
      alignItems: 'center',
      padding: '0 20px',
      gap: '20px',
      zIndex: 1000,
      boxShadow: '0 4px 20px color-mix(in srgb, var(--primary), transparent 90%)'
    }}>
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--foreground)',
          cursor: 'pointer',
          padding: '8px',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          transition: 'all 0.2s'
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'color-mix(in srgb, var(--primary), transparent 85%)'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        <Menu size={24} />
      </button>

      <h1 style={{
        fontSize: '28px',
        fontWeight: '900',
        background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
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
          color: 'var(--muted-foreground)'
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
            border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
            background: 'color-mix(in srgb, var(--card), transparent 20%)',
            color: 'var(--foreground)',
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
            background: 'color-mix(in srgb, var(--muted), transparent 50%)',
            border: 'none',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--primary)',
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
              padding: '0 15px',
              height: '40px',
              background: 'color-mix(in srgb, var(--card), transparent 20%)',
              borderRadius: '20px',
              border: `1px solid color-mix(in srgb, var(--border), transparent 70%)`,
              cursor: 'pointer',
              transition: 'all 0.2s',
              color: 'var(--foreground)',
              fontWeight: '600',
              fontSize: '13px',
              marginTop: '2px'
            }}
          >
            <div style={{
              width: '14px',
              height: '14px',
              borderRadius: '50%',
            background: [
                { id: 'bloodmoon', color: '#ff0000' },
                { id: 'solstice', color: '#ff8c00' },
                { id: 'sahara', color: '#d2b48c' },
                { id: 'enchanted', color: '#10b981' },
                { id: 'shadow', color: '#064e3b' },
                { id: 'cyber', color: '#00ffff' },
                { id: 'abyssal', color: '#1e3a8a' },
                { id: 'amethyst', color: '#8b5cf6' },
                { id: 'synthwave', color: '#ff00ff' },
                { id: 'sakura', color: '#f472b6' },
                { id: 'obsidian', color: '#6b7280' },
              ].find(p => p.id === palette)?.color || 'var(--primary)',
              boxShadow: '0 0 8px color-mix(in srgb, var(--primary), transparent 70%)'
            }} />
            <span className="hidden md:block">
              {[
                { id: 'bloodmoon', color: '#ff0000', name: 'Blood Moon' },
                { id: 'solstice', color: '#ff8c00', name: 'Solstice Flare' },
                { id: 'sahara', color: '#d2b48c', name: 'Sahara Zen' },
                { id: 'enchanted', color: '#10b981', name: 'Enchanted Grove' },
                { id: 'shadow', color: '#064e3b', name: 'Shadow Woods' },
                { id: 'cyber', color: '#00ffff', name: 'Cyber Neon' },
                { id: 'abyssal', color: '#1e3a8a', name: 'Abyssal Azure' },
                { id: 'amethyst', color: '#8b5cf6', name: 'Amethyst Aura' },
                { id: 'synthwave', color: '#ff00ff', name: 'Synthwave Dream' },
                { id: 'sakura', color: '#f472b6', name: 'Sakura Blooms' },
                { id: 'obsidian', color: '#6b7280', name: 'Obsidian Onyx' },
              ].find(p => p.id === palette)?.name || 'Theme'}
            </span>
            <ChevronDown size={14} style={{ transform: showPalettes ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
          </button>
          {showPalettes && (
            <div style={{
              position: 'absolute',
              top: '58px',
              right: 0,
              width: '210px',
              background: 'var(--card)',
              borderRadius: '12px',
              border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
              boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
              padding: '8px',
              zIndex: 1100,
              display: 'grid',
              gridTemplateColumns: '1fr',
              gap: '2px',
              maxHeight: '500px',
              overflowY: 'auto'
            }}>
              {[
                { id: 'bloodmoon', color: '#ff0000', name: 'Blood Moon' },
                { id: 'solstice', color: '#ff8c00', name: 'Solstice Flare' },
                { id: 'sahara', color: '#d2b48c', name: 'Sahara Zen' },
                { id: 'enchanted', color: '#10b981', name: 'Enchanted Grove' },
                { id: 'shadow', color: '#064e3b', name: 'Shadow Woods' },
                { id: 'cyber', color: '#00ffff', name: 'Cyber Neon' },
                { id: 'abyssal', color: '#1e3a8a', name: 'Abyssal Azure' },
                { id: 'amethyst', color: '#8b5cf6', name: 'Amethyst Aura' },
                { id: 'synthwave', color: '#ff00ff', name: 'Synthwave Dream' },
                { id: 'sakura', color: '#f472b6', name: 'Sakura Blooms' },
                { id: 'obsidian', color: '#6b7280', name: 'Obsidian Onyx' },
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
                    background: palette === p.id ? 'color-mix(in srgb, var(--primary), transparent 90%)' : 'transparent',
                    color: palette === p.id ? 'var(--primary)' : 'var(--foreground)',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    width: '100%',
                    textAlign: 'left',
                    fontWeight: palette === p.id ? '700' : '500',
                    fontSize: '13px'
                  }}
                  onMouseEnter={e => {
                    if (palette !== p.id) e.currentTarget.style.background = 'color-mix(in srgb, var(--muted), transparent 50%)';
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
                    border: palette === p.id ? '2px solid var(--foreground)' : 'none',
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
              color: 'var(--foreground)',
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
                background: 'var(--destructive)',
                color: 'var(--destructive-foreground)',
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0 0 15px 0' }}>
                <h3 style={{ margin: 0, fontSize: '16px', color: theme === 'light' ? '#1a1a2e' : '#fff' }}>
                  Notifications
                </h3>
                {notifications.length > 0 && (
                  <button 
                    onClick={clearNotifications}
                    style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Trash2 size={12} /> Clear All
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: '#64748b', fontSize: '14px' }}>
                  No new notifications
                </div>
              ) : (
                notifications.map(notif => (
                  <div 
                    key={notif.id} 
                    onClick={() => markNotificationAsRead(notif.id)}
                    style={{
                      padding: '12px',
                      background: notif.unread
                        ? (theme === 'light' ? 'rgba(0,123,255,0.05)' : 'rgba(255,255,255,0.05)')
                        : 'transparent',
                      borderRadius: '8px',
                      marginBottom: '8px',
                      cursor: 'pointer',
                      border: notif.unread ? `1px solid color-mix(in srgb, var(--primary), transparent 80%)` : '1px solid transparent',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                      <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: theme === 'light' ? '#1a1a2e' : '#fff', fontWeight: notif.unread ? '600' : '400' }}>
                        {notif.text}
                      </p>
                      {notif.unread && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, marginTop: '4px' }} />}
                    </div>
                    <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>
                      {formatDistanceToNow(new Date(notif.timestamp), { addSuffix: true })}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div ref={profileRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setShowProfile(!showProfile)}
            style={{
              background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              border: 'none',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--primary-foreground)',
              fontSize: '20px',
              fontWeight: '800',
              transition: 'all 0.2s',
              boxShadow: '0 4px 12px color-mix(in srgb, var(--primary), transparent 70%)'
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
                <div style={{ fontWeight: '700', fontSize: '16px', color: 'var(--primary)' }}>{userName}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>Level {userLevel} • <strong>{userXP} XP</strong></div>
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
              <div style={{ padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', marginBottom: '4px' }}>
                <div
                  onClick={() => {
                    setShowProfile(false);
                    setSelectedUser(currentUser);
                  }}
                  style={{ padding: '10px', cursor: 'pointer', borderRadius: '8px', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '10px' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'color-mix(in srgb, var(--primary), transparent 90%)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <User size={16} /> 
                  <div style={{ flex: 1, fontWeight: '700' }}>View Full Profile</div>
                  <span style={{ fontSize: '10px', background: 'var(--primary)', color: 'white', padding: '2px 6px', borderRadius: '4px', fontWeight: '800' }}>NEW</span>
                </div>
              </div>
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
