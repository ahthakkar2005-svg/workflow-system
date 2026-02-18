import Layout from "../components/Layout";
import { useEffect, useState } from "react";
import api from "../api";
import CommentThread from "../components/CommentThread";
import ConfettiCelebration from "../components/ConfettiCelebration";
import { getSocket } from "../socket";

export default function MyRequests() {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState(null);
    const [confettiTrigger, setConfettiTrigger] = useState(false);

    const fetchRequests = () => {
        api.get("/request").then(res => {
            setRequests(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    };

    useEffect(() => { fetchRequests(); }, []);

    // Listen for real-time status updates
    useEffect(() => {
        const socket = getSocket();
        if (!socket) return;

        const onApproved = (data) => {
            setRequests(prev => prev.map(r =>
                r._id === data._id ? { ...r, status: data.status, currentLevel: data.currentLevel || r.currentLevel } : r
            ));
            if (data.fullyApproved) {
                setConfettiTrigger(true);
                setTimeout(() => setConfettiTrigger(false), 3000);
            }
        };

        const onRejected = (data) => {
            setRequests(prev => prev.map(r =>
                r._id === data._id ? { ...r, status: "Rejected", rejectionReason: data.reason } : r
            ));
        };

        const onUpdated = (data) => {
            setRequests(prev => prev.map(r =>
                r._id === data._id ? { ...r, status: data.status, currentLevel: data.currentLevel || r.currentLevel } : r
            ));
        };

        socket.on("request:approved", onApproved);
        socket.on("request:rejected", onRejected);
        socket.on("request:updated", onUpdated);

        return () => {
            socket.off("request:approved", onApproved);
            socket.off("request:rejected", onRejected);
            socket.off("request:updated", onUpdated);
        };
    }, []);

    const toggle = (id) => setExpandedId(expandedId === id ? null : id);

    const statusConfig = {
        "Approved": { color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20", icon: "🟢", glow: "shadow-emerald-500/5" },
        "Rejected": { color: "bg-red-500/15 text-red-400 border-red-500/20", icon: "🔴", glow: "shadow-red-500/5" },
        "In Review": { color: "bg-violet-500/15 text-violet-400 border-violet-500/20", icon: "🟣", glow: "shadow-violet-500/5" },
        "Pending": { color: "bg-amber-500/15 text-amber-400 border-amber-500/20", icon: "🟡", glow: "shadow-amber-500/5" },
    };

    return (
        <Layout>
            <ConfettiCelebration trigger={confettiTrigger} />

            <div className="mb-8 animate-fade-in-up">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <span className="text-2xl">📋</span> My Requests
                </h1>
                <p className="text-gray-400 mt-1 ml-10">Track the status of your submitted requests</p>
            </div>

            {loading ? (
                <div className="space-y-4">
                    {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-28 rounded-2xl"></div>)}
                </div>
            ) : requests.length === 0 ? (
                <div className="glass rounded-2xl p-16 text-center animate-scale-in">
                    <span className="text-6xl block mb-4 animate-float" style={{ animationDuration: '3s' }}>📭</span>
                    <p className="text-2xl text-white font-bold mb-2">No requests yet</p>
                    <p className="text-gray-400 mb-6">Submit your first request to get started.</p>
                    <a href="/submit" className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-blue-500/25 transition-all">
                        📝 Create Request <span>→</span>
                    </a>
                </div>
            ) : (
                <div className="space-y-4">
                    {requests.map((r, i) => {
                        const sc = statusConfig[r.status] || statusConfig["Pending"];
                        return (
                            <div
                                key={r._id}
                                className={`glass rounded-2xl overflow-hidden card-hover anim-hidden animate-fade-in-up ${sc.glow}`}
                                style={{ animationDelay: `${i * 80}ms` }}
                            >
                                <div
                                    className="p-6 cursor-pointer group"
                                    onClick={() => toggle(r._id)}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3 flex-wrap">
                                            <span className="text-lg">{sc.icon}</span>
                                            <h3 className="text-lg font-bold text-white">{r.title}</h3>
                                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${sc.color} transition-all duration-500`}>
                                                {r.status}
                                            </span>
                                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${r.priority === "Critical" ? "bg-red-500/15 text-red-400 border-red-500/20" :
                                                r.priority === "High" ? "bg-orange-500/15 text-orange-400 border-orange-500/20" :
                                                    r.priority === "Medium" ? "bg-amber-500/15 text-amber-400 border-amber-500/20" :
                                                        "bg-emerald-500/15 text-emerald-400 border-emerald-500/20"
                                                }`}>
                                                {r.priority}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm">
                                            {/* Progress indicator */}
                                            <div className="flex items-center gap-1.5">
                                                {[...Array(r.totalLevels || 1)].map((_, lvl) => (
                                                    <div
                                                        key={lvl}
                                                        className={`w-2.5 h-2.5 rounded-full transition-all duration-500 ${lvl < r.currentLevel - (r.status === "Pending" ? 1 : 0)
                                                            ? "bg-emerald-400 shadow-lg shadow-emerald-400/30"
                                                            : lvl === r.currentLevel - 1 && r.status !== "Approved" && r.status !== "Rejected"
                                                                ? "bg-amber-400 shadow-lg shadow-amber-400/30 animate-pulse"
                                                                : "bg-gray-600"
                                                            }`}
                                                    ></div>
                                                ))}
                                            </div>
                                            <span className={`transition-transform duration-300 text-gray-500 ${expandedId === r._id ? 'rotate-180' : ''}`}>▼</span>
                                        </div>
                                    </div>
                                    {r.description && <p className="text-gray-400 text-sm mt-2 ml-8">{r.description}</p>}
                                    <p className="text-gray-500 text-xs mt-2 ml-8">{new Date(r.createdAt).toLocaleString()}</p>
                                </div>

                                {/* Expanded Timeline + Comments */}
                                {expandedId === r._id && (
                                    <div className="px-6 pb-6 border-t border-gray-700/30 animate-fade-in-up" style={{ animationDuration: '0.3s' }}>
                                        <h4 className="text-sm font-bold text-gray-300 mt-4 mb-4 flex items-center gap-2">
                                            <span>🕐</span> Approval Timeline
                                        </h4>
                                        {r.approvals && r.approvals.length > 0 ? (
                                            <div className="space-y-4 ml-4 border-l-2 border-gray-700/50 pl-6 relative">
                                                {r.approvals.map((a, idx) => (
                                                    <div key={idx} className="relative anim-hidden animate-fade-in-left" style={{ animationDelay: `${idx * 100}ms` }}>
                                                        <div className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 ${a.action === "approved"
                                                            ? "bg-emerald-500 border-emerald-400 shadow-lg shadow-emerald-500/30"
                                                            : "bg-red-500 border-red-400 shadow-lg shadow-red-500/30"
                                                            }`}></div>
                                                        <div className="glass-light rounded-xl p-3">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <span className="text-sm font-semibold text-white">Level {a.level}</span>
                                                                <span className={`text-xs font-semibold capitalize ${a.action === "approved" ? "text-emerald-400" : "text-red-400"}`}>
                                                                    {a.action === "approved" ? "✓ Approved" : "✕ Rejected"}
                                                                </span>
                                                            </div>
                                                            {a.comment && <p className="text-xs text-gray-400 italic">"{a.comment}"</p>}
                                                            <p className="text-xs text-gray-500 mt-1">{new Date(a.date).toLocaleString()}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="glass-light rounded-xl p-4 text-center">
                                                <span className="text-2xl block mb-2">⏳</span>
                                                <p className="text-gray-400 text-sm">Awaiting first approval</p>
                                            </div>
                                        )}

                                        {r.status === "Rejected" && r.rejectionReason && (
                                            <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                                                <p className="text-red-400 text-sm font-semibold flex items-center gap-2"><span>❌</span> Rejection Reason</p>
                                                <p className="text-red-300 text-sm mt-1">{r.rejectionReason}</p>
                                            </div>
                                        )}

                                        {/* Comment Thread */}
                                        <CommentThread requestId={r._id} />
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </Layout>
    );
}
