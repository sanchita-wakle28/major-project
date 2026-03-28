import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { Save, StickyNote, Wand2, Loader2 } from 'lucide-react';
import { simplifyText } from '../../services/backendApi';

const QuickRevisionNotes = () => {
  const { theme } = useAppContext();
  const { currentUser, updateCurrentUser } = useAuth();
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(true);
  const [isSimplifying, setIsSimplifying] = useState(false);
  const autoSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load notes from user profile on mount / user change
  useEffect(() => {
    setNotes(currentUser?.revisionNotes ?? '');
    setSaved(true);
  }, [currentUser?.id]);

  const saveNotes = (value: string) => {
    updateCurrentUser({ revisionNotes: value });
    setSaved(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setNotes(value);
    setSaved(false);
    // Auto-save after 1.5s of inactivity
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    autoSaveRef.current = setTimeout(() => saveNotes(value), 1500);
  };

  const handleManualSave = () => {
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    saveNotes(notes);
  };

  const handleSimplify = async () => {
    if (!notes.trim() || isSimplifying) return;
    
    setIsSimplifying(true);
    try {
      const simplified = await simplifyText(notes);
      if (simplified) {
        const newNotes = notes + "\n\n--- AI Simplified ---\n" + simplified;
        setNotes(newNotes);
        setSaved(false);
        saveNotes(newNotes);
      }
    } catch (err) {
      console.error("Simplification failed", err);
    } finally {
      setIsSimplifying(false);
    }
  };

  const bg = "hsl(var(--card) / 0.8)";
  const border = "hsl(var(--border) / 0.5)";
  const textColor = "hsl(var(--foreground))";
  const subColor = "hsl(var(--muted-foreground))";

  return (
    <div style={{
      background: bg,
      backdropFilter: 'blur(12px)',
      borderRadius: '16px',
      padding: '20px',
      border: `1px solid ${border}`,
      display: 'flex',
      flexDirection: 'column',
      gap: '12px'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <StickyNote size={18} color="hsl(var(--primary))" />
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: textColor }}>
            Quick Revision Notes
          </h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: saved ? 'hsl(var(--secondary))' : subColor }}>
            {saved ? '✓ Saved' : 'Unsaved…'}
          </span>
          <button
            onClick={handleManualSave}
            disabled={saved || isSimplifying}
            title="Save notes"
            style={{
              background: saved ? 'transparent' : 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))',
              border: saved ? `1px solid hsl(var(--border))` : 'none',
              borderRadius: '8px',
              padding: '5px 10px',
              cursor: (saved || isSimplifying) ? 'default' : 'pointer',
              color: saved ? subColor : 'hsl(var(--primary-foreground))',
              fontSize: '12px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.2s',
              opacity: (saved || isSimplifying) ? 0.5 : 1
            }}
          >
            <Save size={13} /> Save
          </button>

          <button
            onClick={handleSimplify}
            disabled={isSimplifying || !notes.trim()}
            title="Simplify these notes with AI"
            style={{
              background: 'linear-gradient(135deg, hsl(var(--secondary)), hsl(var(--primary)))',
              border: 'none',
              borderRadius: '8px',
              padding: '5px 10px',
              cursor: (isSimplifying || !notes.trim()) ? 'default' : 'pointer',
              color: 'hsl(var(--secondary-foreground))',
              fontSize: '12px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.2s',
              opacity: (isSimplifying || !notes.trim()) ? 0.5 : 1
            }}
            onMouseEnter={e => { if(!isSimplifying && notes.trim()) e.currentTarget.style.transform = 'scale(1.05)'; }}
            onMouseLeave={e => { if(!isSimplifying && notes.trim()) e.currentTarget.style.transform = 'scale(1)'; }}
          >
            {isSimplifying ? <Loader2 size={13} className="spin-animation" style={{ animation: "spin 1s linear infinite" }} /> : <Wand2 size={13} />}
            {isSimplifying ? 'Simplifying...' : 'Magic Wand'}
          </button>
        </div>
      </div>

      {/* Editable area */}
      <textarea
        value={notes}
        onChange={handleChange}
        placeholder="Write anything here — formulas, key points, vocab, reminders…"
        style={{
          width: '100%',
          minHeight: '200px',
          maxHeight: '380px',
          resize: 'vertical',
          background: "hsl(var(--background) / 0.5)",
          border: `1px solid hsl(var(--border))`,
          borderRadius: '10px',
          padding: '12px',
          color: textColor,
          fontSize: '14px',
          lineHeight: '1.7',
          outline: 'none',
          fontFamily: 'inherit',
          boxSizing: 'border-box',
          transition: 'border-color 0.2s'
        }}
        onFocus={e => { e.currentTarget.style.borderColor = 'hsl(var(--primary))'; }}
        onBlur={e => { e.currentTarget.style.borderColor = border; }}
      />

      <p style={{ margin: 0, fontSize: '11px', color: subColor }}>
        Notes are saved automatically to your profile.
      </p>
    </div>
  );
};

export default QuickRevisionNotes;
