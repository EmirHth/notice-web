import { createContext, useCallback, useContext, useState, ReactNode } from "react";
import { AlertTriangle, Check, Info, Trash2, X } from "lucide-react";

type Kind = "success" | "error" | "info" | "confirm";

interface ToastItem {
  id: number;
  kind: Kind;
  message: string;
  onConfirm?: () => void;
  confirmLabel?: string;
}

interface ToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  confirm: (message: string, onConfirm: () => void, confirmLabel?: string) => void;
}

const ToastCtx = createContext<ToastApi | null>(null);
let seq = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (kind: Kind, message: string, onConfirm?: () => void, confirmLabel?: string) => {
      const id = seq++;
      setToasts((list) => [...list, { id, kind, message, onConfirm, confirmLabel }]);
      if (kind !== "confirm") setTimeout(() => remove(id), 3600);
    },
    [remove]
  );

  const api: ToastApi = {
    success: (m) => push("success", m),
    error: (m) => push("error", m),
    info: (m) => push("info", m),
    confirm: (m, onConfirm, confirmLabel) => push("confirm", m, onConfirm, confirmLabel),
  };

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="toaster" aria-live="polite">
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onClose={() => remove(t.id)} />
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

function ToastCard({ toast, onClose }: { toast: ToastItem; onClose: () => void }) {
  const icon =
    toast.kind === "success" ? (
      <Check size={16} />
    ) : toast.kind === "error" ? (
      <AlertTriangle size={16} />
    ) : toast.kind === "confirm" ? (
      <Trash2 size={16} />
    ) : (
      <Info size={16} />
    );

  return (
    <div className={`toast ${toast.kind}`} role={toast.kind === "error" ? "alert" : "status"}>
      <span className="toast-ic">{icon}</span>
      <span className="toast-msg">{toast.message}</span>
      {toast.kind === "confirm" ? (
        <span className="toast-actions">
          <button className="toast-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="toast-btn danger"
            onClick={() => {
              toast.onConfirm?.();
              onClose();
            }}
          >
            {toast.confirmLabel ?? "Delete"}
          </button>
        </span>
      ) : (
        <button className="toast-close" onClick={onClose} aria-label="Dismiss">
          <X size={15} />
        </button>
      )}
      {toast.kind !== "confirm" && <span className="toast-progress" />}
    </div>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
