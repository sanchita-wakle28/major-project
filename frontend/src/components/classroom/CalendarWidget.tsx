import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { getSubjectColor, getStressLevel } from '../../lib/analystUtils';

interface CalendarWidgetProps {
  /** When provided the calendar is in "picker" mode — clicking a day calls this */
  onSelectDate?: (dateStr: string) => void;
  /** Highlight this date (YYYY-MM-DD) as "selected" */
  selectedDate?: string | null;
}

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];
const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const pad = (n: number) => String(n).padStart(2, '0');
const toISO = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

const CalendarWidget = ({ onSelectDate, selectedDate }: CalendarWidgetProps) => {
  const { theme, currentUser } = useAppContext();
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const tasks = currentUser?.tasks || [];

  // Build set of days that have tasks
  const taskDays = new Set<string>();
  tasks.forEach((t: any) => { if (t.dueDate) taskDays.add(t.dueDate); });

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
  ];

  const todayISO = toISO(now.getFullYear(), now.getMonth(), now.getDate());

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };
  const goToday = () => { setViewYear(now.getFullYear()); setViewMonth(now.getMonth()); };

  const bg = "color-mix(in srgb, var(--card), transparent 20%)";
  const border = "color-mix(in srgb, var(--border), transparent 50%)";
  const textColor = "var(--foreground)";
  const subColor = "var(--muted-foreground)";

  return (
    <div style={{
      background: bg,
      backdropFilter: 'blur(12px)',
      borderRadius: '24px',
      padding: '24px',
      border: `1px solid ${border}`,
      color: textColor,
      width: '100%',
      boxShadow: `0 8px 32px color-mix(in srgb, var(--primary), transparent 90%)`,
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button
          onClick={prevMonth}
          style={{ background: "color-mix(in srgb, var(--muted), transparent 90%)", border: "none", borderRadius: "10px", width: "36px", height: "36px", cursor: "pointer", color: textColor, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}
        >
          <ChevronLeft size={18} />
        </button>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: '800', fontSize: '16px' }}>
            {MONTH_NAMES[viewMonth]} {viewYear}
          </div>
          {(viewYear !== now.getFullYear() || viewMonth !== now.getMonth()) && (
            <button
              onClick={goToday}
              style={{ background: 'none', border: 'none', color: "var(--primary)", fontSize: '12px', cursor: 'pointer', padding: '0', marginTop: '4px', fontWeight: '700' }}
            >
              Back to today
            </button>
          )}
        </div>

        <button
          onClick={nextMonth}
          style={{ background: "color-mix(in srgb, var(--muted), transparent 90%)", border: "none", borderRadius: "10px", width: "36px", height: "36px", cursor: "pointer", color: textColor, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Day labels */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', marginBottom: '10px' }}>
        {DAY_NAMES.map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: '12px', fontWeight: '800', color: subColor, padding: '4px 0', opacity: 0.8 }}>
            {d}
          </div>
        ))}
      </div>

      {/* Cells */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px' }}>
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;
          const iso = toISO(viewYear, viewMonth, day);
          const dayEntry = (currentUser?.streakCalendar || []).find(s => s.date === iso);
          const sessions = dayEntry?.sessionsDone || 0;
          const isToday = iso === todayISO;
          const isSelected = iso === selectedDate;
          const isPast = iso < todayISO;
          
          const dayTasks = tasks.filter((t: any) => t.dueDate === iso);
          const stress = getStressLevel(dayTasks);
          const aura = dayTasks.length > 0 ? getSubjectColor(dayTasks[0].title) : null;

          return (
            <div
              key={i}
              onClick={() => onSelectDate?.(iso)}
              style={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '10px',
                padding: '8px 2px 6px',
                overflow: 'hidden',
                background: isSelected 
                  ? "var(--primary)" 
                  : isToday 
                    ? "color-mix(in srgb, var(--primary), transparent 85%)" 
                    : sessions > 0 
                      ? `hsl(var(--primary) / ${Math.min(0.9, sessions * 0.2 + 0.1)})` 
                      : (aura ? `${aura}22` : "transparent"), // Basic course aura
                color: isSelected 
                  ? "var(--primary-foreground)" 
                  : (isToday || sessions > 0 || aura) 
                    ? (aura || "var(--primary)") 
                    : textColor,
                opacity: (isPast && !isSelected && !isToday) ? 0.4 : 1,
                fontWeight: (isToday || isSelected) ? '800' : '600',
                fontSize: '14px',
                cursor: onSelectDate ? 'pointer' : 'default',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                border: isSelected 
                  ? `2px solid var(--primary)` 
                  : isToday 
                    ? `2px solid color-mix(in srgb, var(--primary), transparent 50%)` 
                    : (aura ? `1.5px solid ${aura}66` : `1px solid transparent`),
                minHeight: '44px',
                boxShadow: (isSelected || (isToday && sessions > 0)) ? `0 0 15px ${aura || "var(--primary)"}44` : 'none',
              }}
            >
              {/* Stress Wave SVG */}
              {dayTasks.length > 0 && (
                <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: '14px', opacity: 0.4, pointerEvents: 'none', transform: 'translateY(1px)' }}>
                  <svg viewBox="0 0 100 20" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
                    <path 
                      d={stress === 'high' ? "M0 10 L10 5 L20 15 L30 5 L40 15 L50 5 L60 15 L70 5 L80 15 L90 5 L100 10 L100 20 L0 20 Z" : "M0 10 Q25 5 50 10 Q75 15 100 10 L100 20 L0 20 Z"} 
                      fill={stress === 'high' ? "hsl(0, 84%, 60%)" : (aura || "var(--primary)")} 
                    />
                  </svg>
                </div>
              )}
              {day}
              {!isSelected && dayTasks.length > 0 && (
                <div style={{ display: 'flex', gap: '2px', marginTop: '2px', zIndex: 1 }}>
                  {Array.from({ length: Math.min(dayTasks.length, 3) }).map((_, di) => (
                    <div key={di} style={{ width: '4px', height: '4px', borderRadius: '50%', background: aura || "var(--secondary)" }} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div style={{ marginTop: '20px', display: 'flex', gap: '16px', flexWrap: 'wrap', borderTop: `1px solid ${border}`, paddingTop: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: subColor, fontWeight: '700' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: "var(--primary)", opacity: 0.2 }} />
          Today
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: subColor, fontWeight: '700' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: "var(--primary)", opacity: 0.8 }} />
          Focus Heatmap
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: subColor, fontWeight: '700' }}>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: "var(--secondary)" }} />
          Tasks
        </div>
      </div>

      {onSelectDate && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: "var(--primary)", fontWeight: '700', marginTop: '16px' }}>
          <Calendar size={12} />
          Tap to set date
        </div>
      )}
    </div>
  );
};

export default CalendarWidget;

