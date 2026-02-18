import { useEffect, useState } from "react";
import { useSocket } from "./SocketProvider";
import api from "../api";

function timeAgo(date) {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
}

const actionConfig = {
    REQUEST_CREATE: { icon: "📝", color: "text-blue-400" },
    REQUEST_APPROVE: { icon: "✅", color: "text-emerald-400" },
    REQUEST_REJECT: { icon: "❌", color: "text-red-400" },
    WORKFLOW_CREATE: { icon: "⚙️", color: "text-purple-400" },
    WORKFLOW_DELETE: { icon: "🗑️", color: "text-red-400" },
    USER_REGISTER: { icon: "👤", color: "text-blue-400" },
    USER_LOGIN: { icon: "🔑", color: "text-green-400" },
    USER_ROLE_UPDATE: { icon: "🏷️", color: "text-amber-400" },
    COMMENT_ADD: { icon: "💬", color: "text-cyan-400" }
};

export default function ActivityFeed() {
    const socketCtx = useSocket();
    const [feed, setFeed] = useState([]);
    const [loading, setLoading] = useState(true);

    // Fetch initial feed
    useEffect(() => {
        api.get("/activity")
            .then(res => {
                setFeed(res.data);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, []);

    // Listen for real-time updates
    useEffect(() => {
        if (!socketCtx) return;
        const { activities } = socketCtx;
        if (activities.length > 0) {
            setFeed(prev => {
                const combined = [...activities, ...prev];
                // Deduplicate by keeping unique entries
                const seen = new Set();
                return combined.filter(a => {
                    const key = `${a.action}-${a.details}-${a.createdAt}`;
                    if (seen.has(key)) return false;
                    seen.add(key);
                    return true;
                }).slice(0, 30);
            });
        }
    }, [socketCtx?.activities]); // eslint-disable-line

    return (
        <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <span>⚡</span> Live Activity
                <span className="ml-auto flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-lg shadow-emerald-400/50"></span>
                    <span className="text-xs text-emerald-400 font-medium">Live</span>
                </span>
            </h2>

            {loading ? (
                <div className="space-y-3">
                    {[...Array(5)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl"></div>)}
                </div>
            ) : feed.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-8">No recent activity</p>
            ) : (
                <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                    {feed.map((item, i) => {
                        const config = actionConfig[item.action] || { icon: "📌", color: "text-gray-400" };
                        return (
                            <div
                                key={`${item._id || i}-${item.createdAt}`}
                                className={`flex items-start gap-3 p-3 rounded-xl hover:bg-gray-800/30 transition-all ${i === 0 ? "activity-new-item" : ""}`}
                            >
                                <span className="text-base mt-0.5">{config.icon}</span>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-gray-300 leading-snug">
                                        <span className={`font-semibold ${config.color}`}>
                                            {item.performedBy?.name || "System"}
                                        </span>{" "}
                                        {item.details}
                                    </p>
                                    <p className="text-[10px] text-gray-500 mt-0.5">{timeAgo(item.createdAt)}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
