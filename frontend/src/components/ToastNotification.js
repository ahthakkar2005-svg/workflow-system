import { useSocket } from "./SocketProvider";

export default function ToastNotification() {
    const { toasts, removeToast } = useSocket() || { toasts: [], removeToast: () => { } };

    if (!toasts || toasts.length === 0) return null;

    const typeStyles = {
        success: "border-emerald-500/30 bg-emerald-500/10",
        error: "border-red-500/30 bg-red-500/10",
        warning: "border-amber-500/30 bg-amber-500/10",
        info: "border-blue-500/30 bg-blue-500/10"
    };

    const titleColor = {
        success: "text-emerald-400",
        error: "text-red-400",
        warning: "text-amber-400",
        info: "text-blue-400"
    };

    return (
        <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-3 pointer-events-none" style={{ maxWidth: '380px' }}>
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    className={`pointer-events-auto glass rounded-xl border p-4 shadow-2xl toast-slide-in cursor-pointer ${typeStyles[toast.type] || typeStyles.info}`}
                    onClick={() => removeToast(toast.id)}
                >
                    <div className="flex items-start gap-3">
                        <span className="text-xl mt-0.5 flex-shrink-0">{toast.icon || "🔔"}</span>
                        <div className="flex-1 min-w-0">
                            <p className={`text-sm font-bold ${titleColor[toast.type] || titleColor.info}`}>
                                {toast.title}
                            </p>
                            <p className="text-gray-300 text-xs mt-0.5 leading-relaxed">{toast.message}</p>
                        </div>
                        <button
                            className="text-gray-500 hover:text-white transition-colors text-sm flex-shrink-0"
                            onClick={(e) => { e.stopPropagation(); removeToast(toast.id); }}
                        >
                            ✕
                        </button>
                    </div>
                    {/* Auto-dismiss progress bar */}
                    <div className="mt-2 h-0.5 rounded-full bg-gray-700 overflow-hidden">
                        <div className={`h-full rounded-full toast-progress ${toast.type === "success" ? "bg-emerald-500" : toast.type === "error" ? "bg-red-500" : toast.type === "warning" ? "bg-amber-500" : "bg-blue-500"}`}></div>
                    </div>
                </div>
            ))}
        </div>
    );
}
