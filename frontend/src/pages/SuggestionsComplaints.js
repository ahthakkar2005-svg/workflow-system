import Layout from "../components/Layout";
import { useState, useEffect } from "react";
import api from "../api";

export default function SuggestionsComplaints() {
    const [activeTab, setActiveTab] = useState("submit");
    const [type, setType] = useState("Suggestion");
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [priority, setPriority] = useState("Medium");
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");
    const [myTickets, setMyTickets] = useState([]);
    const [loading, setLoading] = useState(false);
    const [filter, setFilter] = useState("All");

    const fetchMyTickets = async () => {
        setLoading(true);
        try {
            const res = await api.get("/request");
            const filtered = res.data.filter(r => r.requestType === "Suggestion" || r.requestType === "Complaint");
            setMyTickets(filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
        } catch { }
        setLoading(false);
    };

    useEffect(() => { fetchMyTickets(); }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!title.trim()) return setError("Please enter a title.");
        if (!description.trim()) return setError("Please describe your feedback.");

        setSubmitting(true);
        setError("");
        try {
            await api.post("/request", {
                title: `[${type}] ${title}`,
                description,
                requestType: type,
                priority
            });
            setSuccess(`Your ${type.toLowerCase()} has been submitted successfully! A ticket has been generated and sent to the admin/approver team.`);
            setTitle("");
            setDescription("");
            setPriority("Medium");
            setTimeout(() => setSuccess(""), 5000);
            fetchMyTickets();
            setActiveTab("history");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to submit. Please try again.");
        }
        setSubmitting(false);
    };

    const statusConfig = {
        Pending: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/20", icon: "⏳" },
        "In Review": { bg: "bg-blue-500/10", text: "text-blue-400", border: "border-blue-500/20", icon: "🔍" },
        Approved: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/20", icon: "✅" },
        Rejected: { bg: "bg-red-500/10", text: "text-red-400", border: "border-red-500/20", icon: "❌" },
    };

    const filteredTickets = filter === "All" ? myTickets : myTickets.filter(t => t.requestType === filter);

    const suggestions = myTickets.filter(t => t.requestType === "Suggestion");
    const complaints = myTickets.filter(t => t.requestType === "Complaint");

    return (
        <Layout>
            <div className="mb-8 animate-fade-in-up">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <span className="text-2xl">💬</span> Suggestions & Complaints
                </h1>
                <p className="text-gray-400 mt-1 ml-10">Share your feedback or report issues to the management team</p>
            </div>

            {success && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-5 py-3 rounded-xl mb-6 text-sm font-medium animate-scale-in flex items-center gap-2">
                    <span>✅</span> {success}
                </div>
            )}
            {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-5 py-3 rounded-xl mb-6 text-sm font-medium animate-scale-in flex items-center gap-2">
                    <span>❌</span> {error}
                    <button onClick={() => setError("")} className="ml-auto text-red-400 hover:text-red-300">✕</button>
                </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {[
                    { label: "Total Submitted", count: myTickets.length, icon: "📊", gradient: "from-blue-600/20 to-indigo-600/20", border: "border-blue-500/20" },
                    { label: "Suggestions", count: suggestions.length, icon: "💡", gradient: "from-amber-600/20 to-yellow-600/20", border: "border-amber-500/20" },
                    { label: "Complaints", count: complaints.length, icon: "⚠️", gradient: "from-red-600/20 to-orange-600/20", border: "border-red-500/20" },
                    { label: "Resolved", count: myTickets.filter(t => t.status === "Approved").length, icon: "✅", gradient: "from-emerald-600/20 to-green-600/20", border: "border-emerald-500/20" },
                ].map((stat, i) => (
                    <div
                        key={i}
                        className={`bg-gradient-to-br ${stat.gradient} border ${stat.border} rounded-2xl p-4 anim-hidden animate-fade-in-up`}
                        style={{ animationDelay: `${i * 80}ms` }}
                    >
                        <span className="text-xl">{stat.icon}</span>
                        <p className="text-2xl font-bold text-white mt-1">{stat.count}</p>
                        <p className="text-gray-400 text-xs">{stat.label}</p>
                    </div>
                ))}
            </div>

            {/* Tab Switcher */}
            <div className="flex gap-2 mb-6">
                {[
                    { key: "submit", label: "New Submission", icon: "✏️" },
                    { key: "history", label: `My Tickets (${myTickets.length})`, icon: "📋" }
                ].map(tab => (
                    <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center gap-2 ${activeTab === tab.key
                            ? "bg-blue-600/15 text-white border border-blue-500/20"
                            : "text-gray-400 hover:text-white bg-gray-800/30 hover:bg-gray-800/50 border border-gray-700/30"}`}
                    >
                        <span>{tab.icon}</span> {tab.label}
                    </button>
                ))}
            </div>

            {/* Submit Tab */}
            {activeTab === "submit" && (
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-6 animate-fade-in-up">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Type Selector */}
                        <div>
                            <label className="text-sm font-semibold text-gray-300 mb-3 block">What would you like to submit?</label>
                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    { value: "Suggestion", icon: "💡", label: "Suggestion", desc: "Share an idea or improvement", gradient: "from-amber-500 to-yellow-500", activeBg: "bg-amber-500/10", activeBorder: "border-amber-500/30" },
                                    { value: "Complaint", icon: "⚠️", label: "Complaint", desc: "Report an issue or concern", gradient: "from-red-500 to-orange-500", activeBg: "bg-red-500/10", activeBorder: "border-red-500/30" }
                                ].map(opt => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setType(opt.value)}
                                        className={`p-4 rounded-xl border text-left transition-all ${type === opt.value
                                            ? `${opt.activeBg} ${opt.activeBorder} ring-1 ring-offset-0 ring-${opt.value === "Suggestion" ? "amber" : "red"}-500/20`
                                            : "bg-gray-800/30 border-gray-700/30 hover:border-gray-600"}`}
                                    >
                                        <div className="flex items-center gap-3 mb-1">
                                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${opt.gradient} flex items-center justify-center text-lg`}>
                                                {opt.icon}
                                            </div>
                                            <div>
                                                <p className="text-white font-semibold text-sm">{opt.label}</p>
                                                <p className="text-gray-500 text-xs">{opt.desc}</p>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Title */}
                        <div>
                            <label className="text-sm font-semibold text-gray-300 mb-2 block">
                                {type === "Suggestion" ? "💡 Suggestion Title" : "⚠️ Complaint Title"}
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                placeholder={type === "Suggestion" ? "e.g., Add flexible work hours option" : "e.g., AC not working in office"}
                                className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition placeholder-gray-600"
                                required
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label className="text-sm font-semibold text-gray-300 mb-2 block">📝 Description</label>
                            <textarea
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                                placeholder={type === "Suggestion"
                                    ? "Describe your suggestion in detail. What problem does it solve? How would it benefit the team?"
                                    : "Describe your complaint in detail. When did it happen? How is it affecting your work?"}
                                rows={5}
                                className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition placeholder-gray-600 resize-none"
                                required
                            />
                        </div>

                        {/* Priority */}
                        <div>
                            <label className="text-sm font-semibold text-gray-300 mb-3 block">🎯 Priority Level</label>
                            <div className="flex gap-2">
                                {[
                                    { value: "Low", color: "bg-green-500", textColor: "text-green-400", emoji: "🟢" },
                                    { value: "Medium", color: "bg-amber-500", textColor: "text-amber-400", emoji: "🟡" },
                                    { value: "High", color: "bg-orange-500", textColor: "text-orange-400", emoji: "🟠" },
                                    { value: "Critical", color: "bg-red-500", textColor: "text-red-400", emoji: "🔴" },
                                ].map(p => (
                                    <button
                                        key={p.value}
                                        type="button"
                                        onClick={() => setPriority(p.value)}
                                        className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all border ${priority === p.value
                                            ? `${p.color}/15 ${p.textColor} border-${p.value === "Low" ? "green" : p.value === "Medium" ? "amber" : p.value === "High" ? "orange" : "red"}-500/30`
                                            : "bg-gray-800/30 text-gray-500 border-gray-700/30 hover:border-gray-600"
                                            }`}
                                    >
                                        {p.emoji} {p.value}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={submitting}
                            className={`w-full py-3.5 rounded-xl font-bold text-sm transition-all ${type === "Suggestion"
                                ? "bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600"
                                : "bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600"
                                } text-white shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50`}
                        >
                            {submitting ? "⏳ Submitting..." : `📨 Submit ${type}`}
                        </button>

                        <p className="text-[10px] text-gray-600 text-center">
                            Your {type.toLowerCase()} will be reviewed by the admin/approver team. A ticket will be generated automatically.
                        </p>
                    </form>
                </div>
            )}

            {/* History Tab */}
            {activeTab === "history" && (
                <div className="animate-fade-in-up">
                    {/* Filter */}
                    <div className="flex gap-2 mb-4">
                        {["All", "Suggestion", "Complaint"].map(f => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${filter === f
                                    ? "bg-blue-600/15 text-blue-400 border border-blue-500/20"
                                    : "text-gray-500 bg-gray-800/30 hover:text-gray-300 border border-gray-700/30"}`}
                            >
                                {f === "All" ? "📊" : f === "Suggestion" ? "💡" : "⚠️"} {f} ({f === "All" ? myTickets.length : myTickets.filter(t => t.requestType === f).length})
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <div className="space-y-3">
                            {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-24 rounded-xl"></div>)}
                        </div>
                    ) : filteredTickets.length === 0 ? (
                        <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-12 text-center">
                            <span className="text-4xl">📭</span>
                            <p className="text-gray-400 mt-3 text-sm">No {filter === "All" ? "submissions" : filter.toLowerCase() + "s"} yet</p>
                            <button
                                onClick={() => setActiveTab("submit")}
                                className="mt-4 px-5 py-2 rounded-xl bg-blue-600/15 text-blue-400 border border-blue-500/20 text-xs font-semibold hover:bg-blue-600/25 transition"
                            >
                                ✏️ Submit Now
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {filteredTickets.map((ticket, i) => {
                                const sc = statusConfig[ticket.status] || statusConfig.Pending;
                                const isSuggestion = ticket.requestType === "Suggestion";
                                return (
                                    <div
                                        key={ticket._id}
                                        className="bg-[#1e293b]/80 border border-gray-700/50 rounded-xl p-5 hover:border-gray-600/50 transition-all anim-hidden animate-fade-in-up"
                                        style={{ animationDelay: `${i * 60}ms` }}
                                    >
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1.5">
                                                    <span className="text-base">{isSuggestion ? "💡" : "⚠️"}</span>
                                                    <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-md">{ticket.ticketNumber}</span>
                                                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${sc.bg} ${sc.text} ${sc.border}`}>
                                                        {sc.icon} {ticket.status}
                                                    </span>
                                                    <span className={`text-[10px] px-2 py-0.5 rounded-md border ${isSuggestion ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : "bg-red-500/10 text-red-400 border-red-500/20"}`}>
                                                        {ticket.requestType}
                                                    </span>
                                                </div>
                                                <h3 className="text-white font-semibold text-sm truncate">
                                                    {ticket.title.replace(/^\[(Suggestion|Complaint)\]\s*/, "")}
                                                </h3>
                                                <p className="text-gray-500 text-xs mt-1 line-clamp-2">{ticket.description}</p>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <p className="text-gray-500 text-[10px]">{new Date(ticket.createdAt).toLocaleDateString()}</p>
                                                <p className="text-gray-600 text-[10px] mt-0.5">{new Date(ticket.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                                            </div>
                                        </div>

                                        {/* Admin response if any */}
                                        {ticket.approvals?.length > 0 && (
                                            <div className="mt-3 pt-3 border-t border-gray-700/50">
                                                <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-1">Admin Response</p>
                                                {ticket.approvals.map((a, j) => (
                                                    <div key={j} className="flex items-center gap-2 mt-1">
                                                        <span className="text-[10px]">{a.action === "approved" ? "✅" : "❌"}</span>
                                                        <span className="text-xs text-gray-300">{a.comment || `${a.action} by admin`}</span>
                                                        <span className="text-[10px] text-gray-600 ml-auto">{new Date(a.date).toLocaleDateString()}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {ticket.rejectionReason && (
                                            <div className="mt-3 pt-3 border-t border-gray-700/50">
                                                <p className="text-xs text-red-400 flex items-center gap-1.5">
                                                    <span>💬</span> {ticket.rejectionReason}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </Layout>
    );
}
