export function EmptyState({ icon: Icon, message, action }) {
  return (
    <div className="bg-paper border border-line rounded-card p-6 text-center flex flex-col items-center gap-4">
      {Icon && (
        <div className="w-12 h-12 rounded-pill bg-shutter-soft text-shutter-strong flex items-center justify-center">
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
      )}
      <p className="text-base text-muted max-w-[38ch]">{message}</p>
      {action}
    </div>
  );
}
