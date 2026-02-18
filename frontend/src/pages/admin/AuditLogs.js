import Layout from "../../components/Layout";
import { useEffect, useState } from "react";
import api from "../../api";

export default function AuditLogs() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const fetchLogs = (p = 1, action = "") => {
        setLoading(true);
        const params = new URLSearchParams({ page: p, limit: 20 });
        if (action) params.append("action", action);

        api.get(`/admin/audit-logs?${params}`).then(res => {
            setLogs(res.data.logs);
            setTotalPages(res.data.pages);
            setPage(res.data.page);
            setLoading(false);
        }).catch(() => setLoading(false));
    };

    useEffect(() => { fetchLogs(); }, []);

    const handleFilter = (action) => {
        setFilter(action);
        fetchLogs(1, action);
    };

    const actionConfig = {
        "USER_REGISTER": { color: "bg-blue-500/15 text-blue-400 border-blue-500/20", icon: "📝" },
        "USER_LOGIN": { color: "bg-green-500/15 text-green-400 border-green-500/20", icon: "🔑" },
        "REQUEST_CREATE": { color: "bg-purple-500/15 text-purple-400 border-purple-500/20", icon: "📄" },
        "REQUEST_APPROVE": { color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20", icon: "✅" },
        "REQUEST_REJECT": { color: "bg-red-500/15 text-red-400 border-red-500/20", icon: "❌" },
        "WORKFLOW_CREATE": { color: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20", icon: "⚙️" },
        "WORKFLOW_DELETE": { color: "bg-orange-500/15 text-orange-400 border-orange-500/20", icon: "🗑️" },
        "USER_ROLE_UPDATE": { color: "bg-yellow-500/15 text-yellow-400 border-yellow-500/20", icon: "👑" },
    };

    const actions = Object.keys(actionConfig);

    return (
        <Layout>
            <div className="mb-8 animate-fade-in-up">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <span className="text-2xl">📜</span> Audit Logs
                </h1>
                <p className="text-gray-400 mt-1 ml-10">Complete audit trail for all system actions</p>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2 mb-6 anim-hidden animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                <button
                    onClick={() => handleFilter("")}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${!filter ? "bg-blue-600/20 text-blue-400 border border-blue-500/30" : "bg-gray-800/50 text-gray-400 border border-gray-700 hover:border-gray-600"
                        }`}
                >
                    All
                </button>
                {actions.map(a => {
                    const ac = actionConfig[a];
                    return (
                        <button
                            key={a}
                            onClick={() => handleFilter(a)}
                            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1 ${filter === a ? `${ac.color}` : "bg-gray-800/50 text-gray-400 border-gray-700 hover:border-gray-600"
                                }`}
                        >
                            <span className="text-xs">{ac.icon}</span> {a.replace(/_/g, " ")}
                        </button>
                    );
                })}
            </div>

            {loading ? (
                <div className="space-y-2">
                    {[...Array(6)].map((_, i) => <div key={i} className="skeleton h-16 rounded-xl"></div>)}
                </div>
            ) : logs.length === 0 ? (
                <div className="glass rounded-2xl p-16 text-center animate-scale-in">
                    <span className="text-6xl block mb-4 animate-float" style={{ animationDuration: '3s' }}>📜</span>
                    <p className="text-2xl text-white font-bold mb-2">No logs found</p>
                    <p className="text-gray-400">Try removing the filter or wait for activity.</p>
                </div>
            ) : (
                <>
                    {/* Timeline-style logs */}
                    <div className="space-y-3">
                        {logs.map((log, i) => {
                            const ac = actionConfig[log.action] || { color: "bg-gray-500/15 text-gray-400 border-gray-500/20", icon: "📋" };
                            return (
                                <div
                                    key={log._id}
                                    className="glass rounded-xl p-4 card-hover anim-hidden animate-fade-in-up flex items-center gap-4"
                                    style={{ animationDelay: `${i * 50}ms` }}
                                >
                                    <div className="w-10 h-10 rounded-xl bg-gray-800/50 flex items-center justify-center text-lg shrink-0">
                                        {ac.icon}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold border ${ac.color}`}>
                                            {log.action?.replace(/_/g, " ")}
                                        </span>
                                        {log.details && <p className="text-gray-400 text-sm mt-1 truncate">{log.details}</p>}
                                    </div>
                                    <div className="text-right shrink-0">
                                        <p className="text-gray-300 text-sm font-medium">{log.performedBy?.name || "System"}</p>
                                        <p className="text-gray-500 text-xs">{new Date(log.createdAt).toLocaleString()}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-3 mt-8 anim-hidden animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
                            <button
                                onClick={() => fetchLogs(page - 1, filter)}
                                disabled={page <= 1}
                                className="px-5 py-2.5 rounded-xl bg-gray-800/50 border border-gray-700 text-white text-sm font-medium hover:bg-gray-700/50 transition disabled:opacity-30"
                            >
                                ← Previous
                            </button>
                            <div className="flex items-center gap-2">
                                {[...Array(Math.min(totalPages, 5))].map((_, i) => {
                                    const p = i + 1;
                                    return (
                                        <button
                                            key={p}
                                            onClick={() => fetchLogs(p, filter)}
                                            className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${page === p ? "bg-blue-600 text-white" : "bg-gray-800/50 text-gray-400 hover:bg-gray-700/50"
                                                }`}
                                        >
                                            {p}
                                        </button>
                                    );
                                })}
                            </div>
                            <button
                                onClick={() => fetchLogs(page + 1, filter)}
                                disabled={page >= totalPages}
                                className="px-5 py-2.5 rounded-xl bg-gray-800/50 border border-gray-700 text-white text-sm font-medium hover:bg-gray-700/50 transition disabled:opacity-30"
                            >
                                Next →
                            </button>
                        </div>
                    )}
                </>
            )}
        </Layout>
    );
}
