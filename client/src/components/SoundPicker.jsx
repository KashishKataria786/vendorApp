import { useEffect, useRef, useState } from 'react';
import { Bell, BellOff, Check, Volume2 } from 'lucide-react';
import { playSoundEffect, SOUND_OPTIONS, unlockAudio } from '../lib/sound.js';

export function SoundPicker({
  enabled,
  onToggleEnabled,
  soundEffect,
  onSelectSound,
  label = 'Alert Sound',
  compact = false,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeSound =
    SOUND_OPTIONS.find((s) => s.id === soundEffect) || SOUND_OPTIONS[0];

  async function handlePreviewAndSelect(id) {
    onSelectSound(id);
    if (!enabled) onToggleEnabled(true);
    const ok = await unlockAudio();
    if (ok) {
      playSoundEffect(id);
    }
  }

  return (
    <div ref={wrapRef} className="relative inline-flex items-center">
      <div className="inline-flex items-center rounded-md border border-border bg-surface-secondary overflow-hidden">
        <button
          type="button"
          onClick={async () => {
            if (enabled) {
              onToggleEnabled(false);
            } else {
              onToggleEnabled(true);
              const ok = await unlockAudio();
              if (ok) playSoundEffect(soundEffect);
            }
          }}
          aria-label={enabled ? 'Mute alert sound' : 'Turn on alert sound'}
          className={`inline-flex items-center gap-1.5 px-2.5 ${
            compact ? 'min-h-[32px] text-[11px]' : 'min-h-[36px] text-xs'
          } font-bold text-text-primary hover:bg-surface cursor-pointer`}
        >
          {enabled ? (
            <>
              <Bell className="w-3.5 h-3.5 text-success shrink-0" aria-hidden="true" />
              <span className={compact ? 'hidden sm:inline' : ''}>ON</span>
            </>
          ) : (
            <>
              <BellOff className="w-3.5 h-3.5 text-text-muted shrink-0" aria-hidden="true" />
              <span className={compact ? 'hidden sm:inline' : ''}>Off</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label="Choose sound effect"
          className={`inline-flex items-center gap-1 px-2 border-l border-border ${
            compact ? 'min-h-[32px] text-[11px]' : 'min-h-[36px] text-xs'
          } font-semibold text-text-secondary hover:text-text-primary hover:bg-surface cursor-pointer`}
        >
          <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">{activeSound.label}</span>
        </button>
      </div>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute right-0 top-full mt-2 w-64 z-50 bg-surface border border-border rounded-card shadow-elevated overflow-hidden"
        >
          <div className="px-3 py-2 bg-surface-secondary border-b border-divider flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
              {label}
            </span>
            <span className="text-[10px] font-semibold text-text-muted">Tap to preview</span>
          </div>
          <div className="p-1.5 space-y-1">
            {SOUND_OPTIONS.map((opt) => {
              const selected = opt.id === activeSound.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => handlePreviewAndSelect(opt.id)}
                  className={`w-full px-3 py-2 rounded-md text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-brand-soft text-brand-strong'
                      : 'hover:bg-surface-secondary text-text-primary'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{opt.label}</p>
                    <p className="text-[11px] text-text-muted truncate">{opt.desc}</p>
                  </div>
                  {selected ? (
                    <Check className="w-4 h-4 shrink-0 text-brand-strong" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 shrink-0 text-text-muted" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
