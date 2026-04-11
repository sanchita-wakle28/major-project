import { useEffect, useCallback, useState, useRef } from "react";
import { useAppContext } from "../../context/AppContext";
import { BADGE_DEFINITIONS } from "../../data/badges";
import { useAuth } from "../../context/AuthContext";
import { toast } from "sonner";
import { getLevelFromXP } from "../../lib/xpUtils";
import { deleteUserAccount } from "../../services/api";
import { Settings as SettingsIcon, Book, CheckCircle, GraduationCap, Info, HelpCircle } from "lucide-react";
import { getAcademicYearBounds } from "../../lib/dateUtils";

const UserProfileModal = () => {
  const { selectedUser, setSelectedUser, theme, cancelTimer, leaderboard, pinnedCourseIds, togglePinnedCourse, classroomCourses } = useAppContext();
  const { logout, currentUser, updateCurrentUser, revalidateStreak } = useAuth();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showJumpMenu, setShowJumpMenu] = useState(false);
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [editUsername, setEditUsername] = useState("");
  const jumpMenuRef = useRef<HTMLDivElement>(null);

  const handleUsernameChange = async () => {
    if (!editUsername.trim() || !currentUser) return;
    const cleanUsername = editUsername.trim().toLowerCase().replace(/\s/g, '');
    
    if (cleanUsername === currentUser.username) {
      setIsEditingUsername(false);
      return;
    }

    // Validation
    const changeCount = currentUser.usernameChangeCount || 0;
    if (changeCount > 0) {
      const studyStreak = currentUser.streaks?.study || 0;
      const dailyStreak = currentUser.streaks?.daily || 0;
      
      if (studyStreak < 7 || dailyStreak < 30) {
        toast.error(`Conditions not met: ${7-studyStreak} days study & ${30-dailyStreak} days login needed.`);
        return;
      }
    }

    try {
      const { setUsernameOnBackend } = await import("../../services/backendApi");
      const result = await setUsernameOnBackend(cleanUsername);
      
      if (result.success) {
        updateCurrentUser({ 
          username: cleanUsername,
          name: cleanUsername,
          usernameChangeCount: (currentUser.usernameChangeCount || 0) + 1
        });
        toast.success("Username updated! 🎉");
        setIsEditingUsername(false);
      } else {
        toast.error(result.error || "Failed to update username on backend");
      }
    } catch (err) {
      console.error("Username update failed", err);
      toast.error("Technical error while updating username");
    }
  };

  // Find current user's index in leaderboard
  const currentIndex = selectedUser ? leaderboard.findIndex(u => u.id === selectedUser.id) : -1;

  const navigateToUser = (index: number) => {
    if (index >= 0 && index < leaderboard.length) {
      setSelectedUser(leaderboard[index]);
      setShowDeleteConfirm(false);
      setShowJumpMenu(false);
    }
  };

  // Close modal when clicking outside
  const handleBackdropClick = useCallback((e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.id === 'profile-modal-backdrop') {
      setSelectedUser(null);
      setShowDeleteConfirm(false);
      setShowJumpMenu(false);
    }
  }, [setSelectedUser]);

  useEffect(() => {
    if (selectedUser) {
      document.addEventListener('mousedown', handleBackdropClick);
      document.addEventListener('touchstart', handleBackdropClick as any);
    }
    return () => {
      document.removeEventListener('mousedown', handleBackdropClick);
      document.removeEventListener('touchstart', handleBackdropClick as any);
    };
  }, [selectedUser, handleBackdropClick]);

  if (!selectedUser) return null;

  const userBadges = BADGE_DEFINITIONS.filter(b => selectedUser.badges.includes(b.id));
  const isOwnProfile = String(currentUser?.id) === String(selectedUser.id);

  const handleDeleteAccount = async () => {
    if (!currentUser) return;
    
    await deleteUserAccount(currentUser.id);
    
    toast.success("Account deleted successfully. You can create a new account with the same email.");
    setSelectedUser(null);
    setShowDeleteConfirm(false);
    cancelTimer();
    logout();
  };

  const handleModalContentClick = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
  };

  return (
    <div 
      id="profile-modal-backdrop"
      style={{
        position: "fixed",
        top: 0, left: 0, right: 0, bottom: 0,
        zIndex: 2000,
        background: "color-mix(in srgb, var(--background), transparent 20%)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      }}
    >
      <div 
        onMouseDown={handleModalContentClick}
        onTouchStart={handleModalContentClick}
        style={{
          background: "var(--card)",
          borderRadius: "24px",
          padding: "32px",
          width: "90%",
          maxWidth: "600px",
          maxHeight: "85vh",
          overflow: "auto",
          color: "var(--foreground)",
          border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
          boxShadow: "0 20px 50px rgba(0,0,0,0.3)"
        }}
      >
        {/* Header with Navigation */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
          <h2 style={{ fontSize: "22px", fontWeight: "800", margin: 0 }}>User Profile</h2>
          
          {/* Navigation Controls */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {/* Up button */}
            <button
              onClick={() => navigateToUser(currentIndex - 1)}
              disabled={currentIndex <= 0}
              style={{
                width: "36px", height: "36px",
                borderRadius: "10px",
                border: "none",
                cursor: currentIndex <= 0 ? "default" : "pointer",
                background: currentIndex <= 0 ? "color-mix(in srgb, var(--muted), transparent 90%)" : "color-mix(in srgb, var(--primary), transparent 85%)",
                color: currentIndex <= 0 ? "var(--muted-foreground)" : "var(--primary)",
                fontSize: "16px",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s"
              }}
            >▲</button>
            
            {/* Position counter / Jump menu trigger */}
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setShowJumpMenu(!showJumpMenu)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "10px",
                  border: "none",
                  cursor: "pointer",
                  background: "color-mix(in srgb, var(--secondary), transparent 80%)",
                  color: "var(--secondary)",
                  fontSize: "14px",
                  fontWeight: "700",
                  whiteSpace: "nowrap"
                }}
              >
                {currentIndex + 1}/{leaderboard.length} ▾
              </button>
              
              {/* Jump Menu */}
              {showJumpMenu && (
                <div
                  ref={jumpMenuRef}
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  style={{
                    position: "fixed",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    width: "320px",
                    maxHeight: "70vh",
                    display: "flex",
                    flexDirection: "column",
                    background: "var(--card)",
                    borderRadius: "20px",
                    border: "1px solid var(--border)",
                    boxShadow: "0 25px 70px rgba(0,0,0,0.5)",
                    zIndex: 3000,
                    overflow: "hidden"
                  }}
                >
                  {/* Fixed header */}
                  <div style={{
                    padding: "16px",
                    borderBottom: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
                    fontSize: "14px",
                    fontWeight: "800",
                    color: "var(--primary)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexShrink: 0
                  }}>
                    <span>Jump to Player ({leaderboard.length})</span>
                    <button
                      onClick={() => setShowJumpMenu(false)}
                      style={{
                        background: "color-mix(in srgb, var(--muted), transparent 80%)",
                        border: "none",
                        cursor: "pointer",
                        color: "var(--foreground)",
                        borderRadius: "8px",
                        width: "28px", height: "28px",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "14px",
                        fontWeight: "800"
                      }}
                    >✕</button>
                  </div>
                  {/* Scrollable list */}
                  <div style={{
                    overflowY: "auto",
                    flex: 1,
                    padding: "8px",
                    WebkitOverflowScrolling: "touch"
                  }}>
                    {leaderboard.map((user, idx) => (
                      <button
                        key={user.id}
                        onClick={() => navigateToUser(idx)}
                        style={{
                          width: "100%",
                          padding: "12px",
                          borderRadius: "10px",
                          border: "none",
                          cursor: "pointer",
                          background: user.id === selectedUser.id ? "color-mix(in srgb, var(--primary), transparent 80%)" : "transparent",
                          color: "var(--foreground)",
                          textAlign: "left",
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          fontSize: "14px",
                          marginBottom: "4px"
                        }}
                      >
                        <span style={{
                          width: "28px",
                          fontWeight: "800",
                          color: idx === 0 ? "var(--secondary)" : idx === 1 ? "gray" : idx === 2 ? "brown" : "var(--muted-foreground)",
                          textAlign: "center",
                          flexShrink: 0
                        }}>#{idx + 1}</span>
                        <span style={{ flex: 1, fontWeight: "700", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name}</span>
                        <span style={{ color: "var(--muted-foreground)", fontSize: "12px", flexShrink: 0, fontWeight: "600" }}>
                          Lv.{getLevelFromXP(user.xp)}
                        </span>
                        {user.isFakeUser && (
                          <span style={{
                            fontSize: "10px",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            background: "rgba(139,92,246,0.2)",
                            color: "#8B5CF6",
                            fontWeight: "600",
                            flexShrink: 0
                          }}>DEMO</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
            {/* Down button */}
            <button
              onClick={() => navigateToUser(currentIndex + 1)}
              disabled={currentIndex >= leaderboard.length - 1}
              style={{
                width: "36px", height: "36px",
                borderRadius: "10px",
                border: "none",
                cursor: currentIndex >= leaderboard.length - 1 ? "default" : "pointer",
                background: currentIndex >= leaderboard.length - 1 ? "color-mix(in srgb, var(--muted), transparent 90%)" : "color-mix(in srgb, var(--primary), transparent 85%)",
                color: currentIndex >= leaderboard.length - 1 ? "var(--muted-foreground)" : "var(--primary)",
                fontSize: "16px",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s"
              }}
            >▼</button>
            
            {/* Close */}
            <button 
              onClick={() => { setSelectedUser(null); setShowDeleteConfirm(false); setShowJumpMenu(false); }} 
              style={{ 
                background: "color-mix(in srgb, var(--muted), transparent 80%)", 
                border: "none", 
                cursor: "pointer",
                width: "36px", height: "36px",
                borderRadius: "10px",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "18px",
                color: "var(--foreground)",
                fontWeight: "800"
              }}
            >✕</button>
          </div>
        </div>

        {/* User Info */}
        <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "24px" }}>
          <div style={{
            width: "80px", height: "80px",
            borderRadius: "50%",
            background: "linear-gradient(135deg, var(--primary), var(--secondary))",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "36px", fontWeight: "700", color: "var(--primary-foreground)"
          }}>{selectedUser.avatar || (selectedUser.name ? selectedUser.name[0] : 'U')}</div>
          <div>
            <h3 style={{ margin: 0, fontSize: "24px", fontWeight: "800", color: "var(--foreground)" }}>{selectedUser.name || "Unknown User"}</h3>
            
            <div style={{ display: "flex", alignItems: "center", gap: "8px", margin: "5px 0" }}>
              {isOwnProfile && isEditingUsername ? (
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <span style={{ color: "var(--primary)", fontWeight: "700" }}>@</span>
                  <input
                    type="text"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value.toLowerCase().replace(/\s/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleUsernameChange()}
                    autoFocus
                    style={{
                      background: "var(--background)",
                      border: "1px solid var(--primary)",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      color: "var(--foreground)",
                      fontSize: "14px",
                      fontWeight: "700",
                      width: "150px",
                      outline: "none"
                    }}
                  />
                  <button 
                    onClick={handleUsernameChange}
                    style={{ background: "var(--primary)", color: "white", border: "none", borderRadius: "6px", padding: "4px 8px", cursor: "pointer", fontSize: "12px", fontWeight: "700" }}
                  >Save</button>
                  <button 
                    onClick={() => setIsEditingUsername(false)}
                    style={{ background: "color-mix(in srgb, var(--muted), transparent 80%)", color: "var(--foreground)", border: "none", borderRadius: "6px", padding: "4px 8px", cursor: "pointer", fontSize: "12px", fontWeight: "700" }}
                  >Cancel</button>
                </div>
              ) : (
                <>
                  <p style={{ margin: 0, color: "var(--primary)", fontSize: "15px", fontWeight: "700" }}>@{selectedUser.username || "user"}</p>
                  {isOwnProfile && (
                    <button
                      onClick={() => {
                        setEditUsername(selectedUser.username);
                        setIsEditingUsername(true);
                      }}
                      style={{
                        background: "none", border: "none", color: "var(--muted-foreground)", cursor: "pointer", padding: "2px", fontSize: "12px", opacity: 0.7, textDecoration: "underline", display: "flex", alignItems: "center", gap: "4px"
                      }}
                    >
                      (Change)
                    </button>
                  )}
                </>
              )}
            </div>

            <p style={{ margin: "5px 0", fontSize: "14px", color: "var(--muted-foreground)", fontWeight: "600" }}>
              Roll: {selectedUser.rollNumber || "N/A"} • Age: {selectedUser.age || "N/A"}
            </p>
            
            {isOwnProfile && (selectedUser.usernameChangeCount || 0) > 0 && (
              <div style={{ 
                marginTop: "10px", 
                fontSize: "11px", 
                padding: "8px 12px", 
                borderRadius: "8px", 
                background: "color-mix(in srgb, var(--warning), transparent 90%)", 
                border: "1px solid color-mix(in srgb, var(--warning), transparent 80%)",
                color: "var(--foreground)"
              }}>
                <div style={{ fontWeight: "800", marginBottom: "4px", color: "var(--primary)" }}>
                   Next Change Requirements:
                </div>
                <div style={{ display: "flex", gap: "10px" }}>
                   <span style={{ color: (selectedUser.streaks?.study || 0) >= 7 ? "var(--secondary)" : "var(--destructive)", fontWeight: "700" }}>
                     • Study: {selectedUser.streaks?.study || 0}/7 days
                   </span>
                   <span style={{ color: (selectedUser.streaks?.daily || 0) >= 30 ? "var(--secondary)" : "var(--destructive)", fontWeight: "700" }}>
                     • Login: {selectedUser.streaks?.daily || 0}/30 days
                   </span>
                </div>
              </div>
            )}
            
            {isOwnProfile && (selectedUser.usernameChangeCount || 0) === 0 && (
              <p style={{ margin: "4px 0 0 0", fontSize: "11px", color: "var(--secondary)", fontWeight: "700" }}>
                ✨ You can change your username for free once!
              </p>
            )}

            {isOwnProfile && (
              <button
                onClick={revalidateStreak}
                style={{
                  marginTop: "16px",
                  padding: "8px 16px",
                  background: "color-mix(in srgb, var(--primary), transparent 90%)",
                  color: "var(--primary)",
                  border: "1px solid color-mix(in srgb, var(--primary), transparent 70%)",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: "700",
                   cursor: "pointer",
                   display: "flex",
                   alignItems: "center",
                   gap: "8px",
                   transition: "all 0.2s"
                 }}
               >
                 🔄 Re-Sync Progress
               </button>
             )}
          </div>
        </div>
        {/* --- Global Academic Filter System --- */}
        {isOwnProfile && (
          <div style={{
            background: "color-mix(in srgb, var(--primary), transparent 95%)",
            borderRadius: "20px",
            padding: "20px",
            border: "1px solid color-mix(in srgb, var(--primary), transparent 80%)",
            marginBottom: "24px"
          }}>
            <h4 style={{ margin: 0, fontSize: "16px", fontWeight: "800", display: "flex", alignItems: "center", gap: "10px", color: "var(--primary)" }}>
              <SettingsIcon size={18} /> Academic Workspace
            </h4>
            <p style={{ margin: "4px 0 16px 0", fontSize: "12px", color: "var(--muted-foreground)", fontWeight: "600" }}>
              Toggle subjects to include them in your current academic year view once and for all.
            </p>

            <div 
              title="Tip: Pinning a course here instantly unlocks its documents in Revision & Assignments."
              style={{ 
                width: "24px",
                height: "24px",
                borderRadius: "50%",
                background: "color-mix(in srgb, var(--primary), transparent 90%)", 
                color: "var(--primary)", 
                marginBottom: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "help",
                border: "1px solid color-mix(in srgb, var(--primary), transparent 80%)",
                transition: "all 0.2s"
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = "var(--primary)";
                e.currentTarget.style.color = "white";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = "color-mix(in srgb, var(--primary), transparent 90%)";
                e.currentTarget.style.color = "var(--primary)";
              }}
            >
              <HelpCircle size={14} /> 
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "250px", overflowY: "auto", paddingRight: "8px", scrollbarWidth: "thin" }}>
              {classroomCourses.map(course => {
                const isPinned = pinnedCourseIds.includes(course.id);
                const { startDate, endDate } = getAcademicYearBounds();
                const createdDate = course.creationTime ? new Date(course.creationTime) : null;
                const isAcademic = createdDate && createdDate >= startDate && createdDate <= endDate;
                
                return (
                  <div key={course.id} style={{
                    padding: "12px 14px",
                    borderRadius: "12px",
                    background: isPinned ? "color-mix(in srgb, var(--primary), transparent 90%)" : "color-mix(in srgb, var(--background), transparent 50%)",
                    border: `1px solid ${isPinned ? "var(--primary)" : "color-mix(in srgb, var(--border), transparent 50%)"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    transition: "all 0.2s"
                  }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={{ margin: 0, fontSize: "13px", fontWeight: "700", color: "var(--foreground)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {course.name}
                      </p>
                      {isAcademic && <p style={{ margin: 0, fontSize: "10px", color: "var(--primary)", fontWeight: "800" }}>● Current Academic Year</p>}
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); togglePinnedCourse(course.id); }}
                      disabled={isAcademic}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        background: isPinned || isAcademic ? "var(--primary)" : "none",
                        color: isPinned || isAcademic ? "white" : "var(--primary)",
                        border: isAcademic ? "none" : `1px solid var(--primary)`,
                        fontSize: "11px",
                        fontWeight: "800",
                        cursor: isAcademic ? "default" : "pointer",
                        opacity: isAcademic ? 0.6 : 1
                      }}
                    >
                      {isAcademic ? "Standard" : isPinned ? "ACTIVE" : "ADD TO YEAR"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Level", value: selectedUser.level || getLevelFromXP(selectedUser.xp || 0) },
            { label: "Total XP", value: (selectedUser.xp || 0).toLocaleString() },
            { label: "Tasks Done", value: selectedUser.completedTasks || 0 },
            { label: "Sessions", value: selectedUser.pomodoroSessions || 0 }
          ].map(stat => (
            <div key={stat.label} style={{ padding: "18px", borderRadius: "14px", background: "color-mix(in srgb, var(--muted), transparent 85%)", border: "1px solid color-mix(in srgb, var(--border), transparent 70%)" }}>
              <div style={{ fontSize: "13px", opacity: 0.7, fontWeight: "600" }}>{stat.label}</div>
              <div style={{ fontSize: "28px", fontWeight: "800", color: "var(--primary)" }}>{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Streaks */}
        <h4 style={{ marginBottom: "12px", fontSize: "16px", fontWeight: "700" }}>Streaks</h4>
        <div style={{ display: "flex", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "Daily", value: selectedUser.streaks?.daily || 0 },
            { label: "Study", value: selectedUser.streaks?.study || 0 },
            { label: "Tasks", value: selectedUser.streaks?.tasks || 0 }
          ].map(s => (
            <div key={s.label} style={{ flex: 1, padding: "14px", borderRadius: "10px", background: "color-mix(in srgb, var(--muted), transparent 85%)", border: "1px solid color-mix(in srgb, var(--border), transparent 70%)" }}>
              <div style={{ fontSize: "12px", opacity: 0.7, fontWeight: "600" }}>{s.label}</div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "var(--secondary)" }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Badges */}
        <h4 style={{ marginBottom: "12px", fontSize: "16px", fontWeight: "700" }}>Badges ({userBadges.length}/{BADGE_DEFINITIONS.length})</h4>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: isOwnProfile ? "24px" : "0" }}>
          {userBadges.length > 0 ? userBadges.map(badge => (
            <div key={badge.id} style={{
              padding: "8px 14px",
              borderRadius: "10px",
              background: "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 80%), color-mix(in srgb, var(--secondary), transparent 80%))",
              border: "2px solid color-mix(in srgb, var(--primary), transparent 70%)",
              fontSize: "13px",
              fontWeight: "600",
              color: "var(--foreground)"
            }}>{badge.name}</div>
          )) : (
            <p style={{ opacity: 0.6, fontSize: "14px" }}>No badges earned yet</p>
          )}
        </div>

      </div>
    </div>
  );
};

export default UserProfileModal;

