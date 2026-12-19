import { useEffect } from 'react';

export function Toast({ message, onDone }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDone, 3200);
    return () => clearTimeout(timer);
  }, [message, onDone]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-text-primary text-surface px-4 py-2.5 rounded-pill shadow-elevated text-xs font-bold max-w-[90vw] text-center"
    >
      {message}
    </div>
  );
}
