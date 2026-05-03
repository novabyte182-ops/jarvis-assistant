interface Props {
  toasts: { id: number; message: string; type: string }[];
}

export default function ToastContainer({ toasts }: Props) {
  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast ${t.type}`}
          style={
            t.type === 'error'
              ? { borderColor: 'var(--danger)' }
              : t.type === 'success'
                ? { borderColor: 'var(--success)' }
                : undefined
          }
        >
          {t.type === 'error' && '\u26A0\uFE0F '}
          {t.type === 'success' && '\u2705 '}
          {t.message}
        </div>
      ))}
    </div>
  );
}
