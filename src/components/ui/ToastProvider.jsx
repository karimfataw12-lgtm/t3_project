import { createContext, useCallback, useMemo, useRef, useState } from 'react';
import './Toast.css';

export const ToastContext = createContext(null);

let idCounter = 0;

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});

  const removeToast = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
  }, []);

  const pushToast = useCallback(
    ({ type = 'info', title = '', message = '', duration = 4000 }) => {
      const id = ++idCounter;
      setToasts((list) => [...list.slice(-2), { id, type, title, message }]);

      if (duration > 0) {
        timersRef.current[id] = setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  // same object on every render, so effects that use it don't run again
  const api = useMemo(() => ({
    success: (title, message) => pushToast({ type: 'success', title, message }),
    error: (title, message) => pushToast({ type: 'error', title, message }),
    info: (title, message) => pushToast({ type: 'info', title, message }),
  }), [pushToast]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-viewport" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`} role="status">
            <span className="toast-icon" aria-hidden="true">
              {t.type === 'success' ? '✓' : t.type === 'error' ? '!' : 'i'}
            </span>
            <div className="toast-body">
              {t.title && <p className="toast-title">{t.title}</p>}
              {t.message && <p className="toast-message">{t.message}</p>}
            </div>
            <button
              type="button"
              className="toast-close"
              onClick={() => removeToast(t.id)}
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}