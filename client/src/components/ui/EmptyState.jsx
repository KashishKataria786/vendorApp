export function EmptyState({ icon: Icon, message, action }) {
  return (
    <div className="bg-surface border border-border rounded-card shadow-card p-8 text-center flex flex-col items-center gap-4">
      {Icon && (
        <div className="w-12 h-12 rounded-lg bg-brand-soft text-brand-strong flex items-center justify-center">
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
      )}
      <p className="text-sm font-medium text-text-secondary max-w-[40ch]">{message}</p>
      {action}
    </div>
  );
}
