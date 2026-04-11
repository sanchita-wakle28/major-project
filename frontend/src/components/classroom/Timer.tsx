import { useEffect, useState } from "react";
import { useAppContext } from "../../context/AppContext";
import { toast } from "sonner";
import { getBreakForDuration } from "../../lib/xpUtils";

const Timer = () => {
  const { 
    time, setTime, running, setRunning, sessionType, setSessionType, 
    completePomodoroSession, completeTaskById, activeTaskTitle, setActiveTaskTitle,
    activeTaskId, setActiveTaskId, activeTaskDuration, setActiveTaskDuration
  } = useAppContext();
  
  const [isBreak, setIsBreak] = useState(false);
  const [breakTime, setBreakTime] = useState(0);
  const [selectedDuration, setSelectedDuration] = useState(25);
  const [showCustomize, setShowCustomize] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(25);

  // Sync selectedDuration with activeTaskDuration when a task starts
  useEffect(() => {
    if (activeTaskDuration) {
      setSelectedDuration(activeTaskDuration);
      setShowCustomize(false);
    }
  }, [activeTaskDuration]);

  // Main timer effect
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (running && time > 0) {
      interval = setInterval(() => setTime(prev => prev - 1), 1000);
    } else if (time === 0 && running && !isBreak) {
      // Focus session completed
      setRunning(false);

      // ONLY award XP if: 1) linked to a task, 2) duration >= 20 min
      // Use activeTaskDuration (set directly from task) to ensure correct XP/break
      const awardDuration = activeTaskDuration || selectedDuration;
      
      if (activeTaskId && awardDuration >= 20) {
        // XP = duration (1:1 ratio, 20 min = 20 XP, 120 min = 120 XP)
        completePomodoroSession(awardDuration, activeTaskTitle);
        
        // Mark the task as completed
        completeTaskById(activeTaskId);
        
        toast.success(`Focus session complete! +${awardDuration} XP`);

        // Start automatic break (only for task-linked 20+ min sessions)
        const breakMins = getBreakForDuration(awardDuration);
        setIsBreak(true);
        setBreakTime(breakMins * 60);

        // Detach after focus ends
        setActiveTaskTitle(null);
        setActiveTaskId(null);
        setActiveTaskDuration(null);
      } else if (activeTaskId && awardDuration < 20) {
        // Task linked but under 20 min - NO XP, NO break, but mark task complete
        completeTaskById(activeTaskId);
        toast.info("Session under 20 min - no XP or break awarded");
        setActiveTaskTitle(null);
        setActiveTaskId(null);
        setActiveTaskDuration(null);
      } else {
        // Not linked to task (started from timer box) - NO XP, NO break ever
        toast.info("Session completed - no XP (start from Tasks for XP)");
      }
    }
    return () => clearInterval(interval);
  }, [running, time, setTime, setRunning, completePomodoroSession, isBreak, selectedDuration, activeTaskTitle, activeTaskDuration]);

  // Break timer effect - cannot be paused or stopped, only cancelled
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isBreak && breakTime > 0) {
      interval = setInterval(() => setBreakTime(prev => prev - 1), 1000);
    } else if (isBreak && breakTime === 0) {
      setIsBreak(false);
      toast.info("Break over! Ready for next focus session?");
    }
    return () => clearInterval(interval);
  }, [isBreak, breakTime]);

  const selectDuration = (minutes: number) => {
    // Picking a duration from the timer box is NEVER task-linked
    setActiveTaskTitle(null);
    setActiveTaskId(null);

    const capped = Math.min(120, Math.max(0, minutes));
    setSelectedDuration(capped);
    setSessionType(capped === 25 ? "focus" : "custom");
    setRunning(false);
    setTime(capped * 60);
    setIsBreak(false);
    setShowCustomize(false);
  };

  const handleCustomApply = () => {
    selectDuration(customMinutes);
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60).toString().padStart(2, "0");
    const sec = (s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  };

  const handleStart = () => {
    if (!running && time > 0) {
      setRunning(true);
    }
  };

  const handlePause = () => {
    setRunning(false);
  };

  const handleCancel = () => {
    setRunning(false);
    setIsBreak(false);
    setBreakTime(0);
    setTime(selectedDuration * 60);
    setActiveTaskTitle(null);
    setActiveTaskId(null);
    setActiveTaskDuration(null);
    toast.warning("Session cancelled - No XP earned");
  };

  const handleCancelBreak = () => {
    setIsBreak(false);
    setBreakTime(0);
    toast.info("Break cancelled. No timer set.");
  };

  const breakMinutes = getBreakForDuration(selectedDuration);

  // Preset options for quick selection
  const presetOptions = [25, 50, 75, 100, 120];

  return (
    <div style={{
      flex: 1,
      padding: "20px",
      borderRadius: "20px",
      background: "linear-gradient(135deg, var(--primary), var(--secondary))",
      color: "var(--primary-foreground)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: "12px",
      boxShadow: `0 10px 40px hsl(var(--primary) / ${isBreak ? '0.35' : '0.25'})`,
      minWidth: "280px",
      position: "relative"
    }}>
      {/* Focus / Customize Toggle - only changes UI view, doesn't reset running timer */}
      <div style={{ display: "flex", gap: "8px" }}>
        <button
          onClick={() => {
            // Only switch view, don't reset timer if running
            if (!running) {
              selectDuration(25);
            }
            setShowCustomize(false);
          }}
          style={{
            padding: "10px 20px",
            borderRadius: "10px",
            border: "none",
            cursor: "pointer",
            background: !showCustomize 
              ? "color-mix(in srgb, var(--primary-foreground), transparent 65%)" 
              : "color-mix(in srgb, var(--primary-foreground), transparent 85%)",
            color: "var(--primary-foreground)",
            fontSize: "16px",
            fontWeight: "700"
          }}
        >
          Focus
        </button>
        <button
          onClick={() => {
            if (activeTaskTitle) {
              toast.info("Finish or cancel your current task to change settings.");
              return;
            }
            setShowCustomize(true);
          }}
          disabled={!!activeTaskTitle}
          style={{
            padding: "10px 20px",
            borderRadius: "10px",
            border: "none",
            cursor: activeTaskTitle ? "not-allowed" : "pointer",
            background: showCustomize 
              ? "color-mix(in srgb, var(--primary-foreground), transparent 65%)" 
              : "color-mix(in srgb, var(--primary-foreground), transparent 85%)",
            color: "var(--primary-foreground)",
            fontSize: "16px",
            fontWeight: "700",
            opacity: activeTaskTitle ? 0.5 : 1
          }}
        >
          Customize
        </button>
      </div>

      {/* Active Task Title - no XP/break info shown */}
      {activeTaskTitle && (
        <div style={{
          padding: "10px 18px",
          background: "color-mix(in srgb, var(--primary-foreground), transparent 80%)",
          borderRadius: "10px",
          fontSize: "14px",
          fontWeight: "800",
          maxWidth: "100%",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap"
        }}>
          Working on: {activeTaskTitle}
        </div>
      )}

      {/* Customize Panel - Type only, no presets */}
      {showCustomize && !isBreak && !activeTaskTitle && (
        <div style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          padding: "16px",
          background: "color-mix(in srgb, var(--primary-foreground), transparent 85%)",
          borderRadius: "12px",
          width: "100%",
          maxWidth: "280px"
        }}>
          {/* Manual input only - no presets */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", justifyContent: "center" }}>
            <span style={{ fontSize: "14px", fontWeight: "600" }}>Duration:</span>
            <input
              type="number"
              min={0}
              max={120}
              value={customMinutes}
              onChange={(e) => setCustomMinutes(Math.min(120, Math.max(0, parseInt(e.target.value) || 0)))}
              style={{
                width: "70px",
                padding: "10px",
                borderRadius: "8px",
                border: "none",
                background: "rgba(255,255,255,0.25)",
                color: "#fff",
                fontSize: "18px",
                fontWeight: "700",
                textAlign: "center"
              }}
            />
            <span style={{ fontSize: "14px" }}>min</span>
            <button
              onClick={handleCustomApply}
              style={{
                padding: "10px 18px",
                borderRadius: "8px",
                border: "none",
                cursor: "pointer",
                background: "var(--primary-foreground)",
                color: "var(--primary)",
                fontSize: "14px",
                fontWeight: "700"
              }}
            >
              Set
            </button>
          </div>
          
          {/* Note: Timer started from here won't count XP */}
          <div style={{
            fontSize: "12px",
            textAlign: "center",
            opacity: 0.9,
            fontWeight: "600",
            color: "#fbbf24",
            padding: "8px",
            background: "rgba(251,191,36,0.15)",
            borderRadius: "8px"
          }}>
            Timers started here do NOT count XP. Start from Tasks for XP.
          </div>
        </div>
      )}

      {/* Break indicator */}
      {isBreak && (
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "10px 18px",
          background: "rgba(255,255,255,0.25)",
          borderRadius: "10px"
        }}>
          <span style={{ fontWeight: "700", fontSize: "16px" }}>Break Time</span>
        </div>
      )}

      {/* Main Timer Display */}
      <h1 style={{ 
        fontSize: "72px", 
        fontWeight: "800", 
        margin: 0,
        letterSpacing: "-0.04em",
        textShadow: "0 4px 20px rgba(0,0,0,0.2)"
      }}>
        {isBreak ? formatTime(breakTime) : formatTime(time)}
      </h1>


      {/* Timer Controls - Focus mode */}
      {!isBreak && (
        <div style={{ display: "flex", gap: "12px" }}>
          {running ? (
            <button onClick={handlePause} style={{
              padding: "12px 32px",
              borderRadius: "12px",
              border: "none",
              cursor: "pointer",
              background: "var(--background)",
              color: "var(--primary)",
              fontSize: "15px",
              fontWeight: "700",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 4px 16px rgba(0,0,0,0.15)"
            }}>
              Pause
            </button>
          ) : (
            <button onClick={handleStart} style={{
              padding: "12px 32px",
              borderRadius: "12px",
              border: "none",
              cursor: "pointer",
              background: "var(--background)",
              color: "var(--primary)",
              fontSize: "15px",
              fontWeight: "700",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 4px 16px rgba(0,0,0,0.15)"
            }}>
              Start
            </button>
          )}
        </div>
      )}

      {/* Cancel button when a task is linked */}
      {activeTaskTitle && !isBreak && (
        <button onClick={handleCancel} style={{
          padding: "10px 24px",
          borderRadius: "10px",
          border: "none",
          cursor: "pointer",
          background: "rgba(239,68,68,0.85)",
          color: "#fff",
          fontSize: "14px",
          fontWeight: "700",
          display: "flex",
          alignItems: "center",
          gap: "6px"
        }}>
          Cancel Session
        </button>
      )}

      {/* Break Controls - Can only cancel */}
      {isBreak && (
        <button onClick={handleCancelBreak} style={{
          padding: "10px 24px",
          borderRadius: "10px",
          border: "none",
          cursor: "pointer",
          background: "rgba(255,255,255,0.25)",
          color: "#fff",
          fontSize: "14px",
          fontWeight: "700",
          display: "flex",
          alignItems: "center",
          gap: "6px"
        }}>
          Cancel Break
        </button>
      )}

      {!activeTaskTitle && !isBreak && (
        <div style={{
          fontSize: "12px",
          fontWeight: "600",
          opacity: 0.8,
          padding: "8px 14px",
          background: "rgba(255,255,255,0.15)",
          borderRadius: "8px"
        }}>
          Start a task to count this session in your stats
        </div>
      )}
    </div>
  );
};

export default Timer;

