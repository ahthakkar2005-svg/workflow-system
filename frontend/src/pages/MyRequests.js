import Layout from "../components/Layout";
import { useEffect, useState } from "react";
import api from "../api";
import CommentThread from "../components/CommentThread";
import ConfettiCelebration from "../components/ConfettiCelebration";
import { getSocket } from "../socket";

// ---------- Leave Calendar Component ----------
function LeaveCalendar({ leaveRequests }) {
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthName = currentMonth.toLocaleString("default", { month: "long", year: "numeric" });

    // Build map of date → status
    const dateMap = {};
    (leaveRequests || []).forEach(r => {
        if (!r.leaveStartDate || !r.leaveEndDate) return;
        const start = new Date(r.leaveStartDate);
        const end = new Date(r.leaveEndDate);
        const d = new Date(start);
        while (d <= end) {
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            // Priority: Approved > Pending/In Review > Rejected
            if (!dateMap[key] || (r.status === "Approved") || (r.status !== "Rejected" && dateMap[key] === "Rejected")) {
                dateMap[key] = r.status;
            }
            d.setDate(d.getDate() + 1);
        }
    });

    const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
    const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

    const days = [];
    // Empty cells for start of month
    for (let i = 0; i < firstDay; i++) {
        days.push(<div key={`empty-${i}`} className="h-10"></div>);
    }
    // Day cells
    for (let day = 1; day <= daysInMonth; day++) {
        const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const status = dateMap[key];
        const isToday = new Date().getFullYear() === year && new Date().getMonth() === month && new Date().getDate() === day;
        const isWeekend = new Date(year, month, day).getDay() === 0 || new Date(year, month, day).getDay() === 6;

        let dotColor = "";
        let bgColor = "";
        if (status === "Approved") {
            dotColor = "bg-emerald-400";
            bgColor = "bg-emerald-500/10";
        } else if (status === "Pending" || status === "In Review") {
            dotColor = "bg-amber-400";
            bgColor = "bg-amber-500/10";
        } else if (status === "Rejected") {
            dotColor = "bg-red-400";
            bgColor = "bg-red-500/10";
        }

        days.push(
            <div key={day} className={`h-10 flex flex-col items-center justify-center rounded-lg relative transition-all
                ${bgColor}
                ${isToday ? "ring-2 ring-blue-500/50" : ""}
                ${isWeekend ? "text-gray-600" : "text-gray-300"}
            `}>
                <span className="text-xs font-medium">{day}</span>
                {dotColor && <div className={`w-1.5 h-1.5 rounded-full ${dotColor} absolute bottom-1`}></div>}
                {status === "Approved" && <span className="absolute top-0.5 right-1 text-[8px]">✓</span>}
            </div>
        );
    }

    return (
        <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5 mb-6">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>📅</span> Leave Calendar
                </h3>
                <div className="flex items-center gap-2">
                    <button onClick={prevMonth} className="p-1.5 rounded-lg bg-gray-800/50 border border-gray-700/50 text-gray-400 hover:text-white transition-all text-xs">◀</button>
                    <span className="text-sm font-semibold text-white min-w-[140px] text-center">{monthName}</span>
                    <button onClick={nextMonth} className="p-1.5 rounded-lg bg-gray-800/50 border border-gray-700/50 text-gray-400 hover:text-white transition-all text-xs">▶</button>
                </div>
            </div>

            {/* Day headers */}
            <div className="grid grid-cols-7 gap-1 mb-1">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
                    <div key={d} className="text-center text-[10px] text-gray-500 font-semibold uppercase tracking-wider py-1">{d}</div>
                ))}
            </div>

            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1">
                {days}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-4 mt-4 pt-3 border-t border-gray-700/50">
                <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400"></div>
                    <span className="text-[10px] text-gray-400">Approved</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400"></div>
                    <span className="text-[10px] text-gray-400">Pending</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-400"></div>
                    <span className="text-[10px] text-gray-400">Rejected</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded ring-2 ring-blue-500/50"></div>
                    <span className="text-[10px] text-gray-400">Today</span>
                </div>
            </div>
        </div>
    );
}

// ---------- Main Component ----------
export default function MyRequests() {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState(null);
    const [confettiTrigger, setConfettiTrigger] = useState(false);
    const [userProfile, setUserProfile] = useState(null);

    const fetchRequests = () => {
        api.get("/request").then(res => {
            setRequests(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    };

    useEffect(() => { fetchRequests(); }, []);

    // Fetch user profile for leave balance
    useEffect(() => {
        api.get("/auth/me").then(res => setUserProfile(res.data)).catch(() => { });
    }, []);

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

    // Leave stats
    const leaveRequests = requests.filter(r => r.requestType === "Leave");
    const approvedLeaves = leaveRequests.filter(r => r.status === "Approved");
    const pendingLeaves = leaveRequests.filter(r => r.status === "Pending" || r.status === "In Review");
    const totalLeaveDaysTaken = approvedLeaves.reduce((sum, r) => sum + (r.leaveDays || 0), 0);
    const pendingLeaveDays = pendingLeaves.reduce((sum, r) => sum + (r.leaveDays || 0), 0);

    const statusConfig = {
        "Approved": { color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20", icon: "🟢" },
        "Rejected": { color: "bg-red-500/15 text-red-400 border-red-500/20", icon: "🔴" },
        "In Review": { color: "bg-violet-500/15 text-violet-400 border-violet-500/20", icon: "🟣" },
        "Pending": { color: "bg-amber-500/15 text-amber-400 border-amber-500/20", icon: "🟡" },
    };

    return (
        <Layout>
            <ConfettiCelebration trigger={confettiTrigger} />

            <div className="mb-6">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <span className="text-2xl">📋</span> My Requests
                </h1>
                <p className="text-gray-400 mt-1 ml-10">Track the status of your submitted requests</p>
            </div>

            {/* Leave Dashboard */}
            {userProfile?.leaveBalance && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
                    {/* Leave Balance Card with Progress Bars */}
                    <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
                            <span>📊</span> Leave Balance
                        </h3>
                        <div className="space-y-4">
                            {[
                                { key: "casual", label: "Casual Leave", icon: "🌴", max: 12, color: "bg-cyan-500", textColor: "text-cyan-400" },
                                { key: "sick", label: "Sick Leave", icon: "🏥", max: 10, color: "bg-orange-500", textColor: "text-orange-400" },
                                { key: "earned", label: "Earned Leave", icon: "⭐", max: 15, color: "bg-purple-500", textColor: "text-purple-400" },
                            ].map(lt => {
                                const bal = userProfile.leaveBalance[lt.key] ?? lt.max;
                                const used = lt.max - bal;
                                const pct = Math.round((bal / lt.max) * 100);
                                return (
                                    <div key={lt.key}>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span className="text-xs text-gray-400 flex items-center gap-1.5">
                                                <span>{lt.icon}</span> {lt.label}
                                            </span>
                                            <span className={`text-xs font-bold ${bal <= 2 ? "text-red-400" : "text-white"}`}>
                                                {bal} / {lt.max}
                                            </span>
                                        </div>
                                        <div className="h-2.5 rounded-full bg-gray-700/50 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${lt.color} transition-all duration-700`}
                                                style={{ width: `${pct}%` }}
                                            ></div>
                                        </div>
                                        <p className="text-[10px] text-gray-600 mt-1">{used} used • {bal} remaining</p>
                                    </div>
                                );
                            })}
                            <div className="pt-3 border-t border-gray-700/50">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-gray-500">Total Remaining</span>
                                    <span className="text-sm font-bold text-white">
                                        {(userProfile.leaveBalance.casual ?? 12) + (userProfile.leaveBalance.sick ?? 10) + (userProfile.leaveBalance.earned ?? 15)} days
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Attendance Overview Card */}
                    <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
                            <span>📈</span> This Month's Attendance
                        </h3>
                        {(() => {
                            const now = new Date();
                            const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
                            let workingDays = 0;
                            for (let d = 1; d <= daysInMonth; d++) {
                                const day = new Date(now.getFullYear(), now.getMonth(), d).getDay();
                                if (day !== 0 && day !== 6) workingDays++;
                            }

                            // Count approved leave days in this month
                            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                            const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                            let absentDays = 0;
                            approvedLeaves.forEach(r => {
                                if (!r.leaveStartDate || !r.leaveEndDate) return;
                                const s = new Date(r.leaveStartDate);
                                const e = new Date(r.leaveEndDate);
                                const d = new Date(Math.max(s, monthStart));
                                const end = new Date(Math.min(e, monthEnd));
                                while (d <= end) {
                                    const day = d.getDay();
                                    if (day !== 0 && day !== 6) absentDays++;
                                    d.setDate(d.getDate() + 1);
                                }
                            });

                            const presentDays = Math.max(0, workingDays - absentDays);
                            const attendancePct = workingDays > 0 ? Math.round((presentDays / workingDays) * 100) : 100;
                            const circumference = 2 * Math.PI * 40;
                            const offset = circumference - (attendancePct / 100) * circumference;

                            return (
                                <div className="flex flex-col items-center">
                                    {/* Progress Ring */}
                                    <div className="relative w-28 h-28 mb-4">
                                        <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
                                            <circle cx="50" cy="50" r="40" fill="none" stroke="#1f2937" strokeWidth="8" />
                                            <circle cx="50" cy="50" r="40" fill="none"
                                                stroke={attendancePct >= 90 ? "#10b981" : attendancePct >= 75 ? "#f59e0b" : "#ef4444"}
                                                strokeWidth="8" strokeLinecap="round"
                                                strokeDasharray={circumference}
                                                strokeDashoffset={offset}
                                                style={{ transition: "stroke-dashoffset 1s ease-out" }}
                                            />
                                        </svg>
                                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                                            <span className={`text-xl font-bold ${attendancePct >= 90 ? "text-emerald-400" : attendancePct >= 75 ? "text-amber-400" : "text-red-400"}`}>
                                                {attendancePct}%
                                            </span>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-3 gap-3 w-full text-center">
                                        <div>
                                            <p className="text-lg font-bold text-white">{workingDays}</p>
                                            <p className="text-[10px] text-gray-500">Working Days</p>
                                        </div>
                                        <div>
                                            <p className="text-lg font-bold text-emerald-400">{presentDays}</p>
                                            <p className="text-[10px] text-gray-500">Present</p>
                                        </div>
                                        <div>
                                            <p className="text-lg font-bold text-red-400">{absentDays}</p>
                                            <p className="text-[10px] text-gray-500">On Leave</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>

                    {/* Leave Usage Stats */}
                    <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
                            <span>📋</span> Leave Usage Summary
                        </h3>
                        <div className="space-y-3">
                            {/* Total stats */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-center">
                                    <p className="text-xl font-bold text-emerald-400">{approvedLeaves.length}</p>
                                    <p className="text-[10px] text-gray-400">Approved</p>
                                </div>
                                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-center">
                                    <p className="text-xl font-bold text-amber-400">{pendingLeaves.length}</p>
                                    <p className="text-[10px] text-gray-400">Pending</p>
                                </div>
                            </div>

                            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-center">
                                <p className="text-2xl font-bold text-blue-400">{totalLeaveDaysTaken}</p>
                                <p className="text-[10px] text-gray-400">Total Days Taken This Year</p>
                            </div>

                            {/* Per-type breakdown */}
                            <div className="pt-2 border-t border-gray-700/50">
                                <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">By Type</p>
                                {["Casual", "Sick", "Earned", "Unpaid"].map(type => {
                                    const typeLeaves = approvedLeaves.filter(r => r.leaveType === type);
                                    const days = typeLeaves.reduce((s, r) => s + (r.leaveDays || 0), 0);
                                    const icons = { Casual: "🌴", Sick: "🏥", Earned: "⭐", Unpaid: "💸" };
                                    return days > 0 ? (
                                        <div key={type} className="flex items-center justify-between py-1.5">
                                            <span className="text-xs text-gray-400 flex items-center gap-1.5">
                                                <span>{icons[type]}</span> {type}
                                            </span>
                                            <span className="text-xs font-bold text-white">{days} day{days > 1 ? "s" : ""}</span>
                                        </div>
                                    ) : null;
                                })}
                                {totalLeaveDaysTaken === 0 && (
                                    <p className="text-xs text-gray-600 text-center py-2">No leaves taken yet</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Leave Calendar */}
            <LeaveCalendar leaveRequests={leaveRequests} />


            {loading ? (
                <div className="space-y-4">
                    {[...Array(3)].map((_, i) => <div key={i} className="h-28 rounded-2xl bg-gray-800/50 animate-pulse"></div>)}
                </div>
            ) : requests.length === 0 ? (
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-16 text-center">
                    <span className="text-6xl block mb-4">📭</span>
                    <p className="text-2xl text-white font-bold mb-2">No requests yet</p>
                    <p className="text-gray-400 mb-6">Submit your first request to get started.</p>
                    <a href="/submit" className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all">
                        📝 Create Request →
                    </a>
                </div>
            ) : (
                <div className="space-y-3">
                    {requests.map((r) => {
                        const sc = statusConfig[r.status] || statusConfig["Pending"];
                        return (
                            <div
                                key={r._id}
                                className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl overflow-hidden hover:border-gray-600/50 transition-all"
                            >
                                <div
                                    className="p-5 cursor-pointer"
                                    onClick={() => toggle(r._id)}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3 flex-wrap">
                                            {/* Ticket Number */}
                                            <span className="text-blue-400 font-mono text-xs font-semibold bg-blue-500/10 border border-blue-500/20 px-2 py-1 rounded-lg">
                                                {r.ticketNumber || "—"}
                                            </span>
                                            <span className="text-lg">{sc.icon}</span>
                                            <h3 className="text-base font-bold text-white">{r.title}</h3>
                                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${sc.color}`}>
                                                {r.status}
                                            </span>
                                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${r.priority === "Critical" ? "bg-red-500/15 text-red-400 border-red-500/20" :
                                                r.priority === "High" ? "bg-orange-500/15 text-orange-400 border-orange-500/20" :
                                                    r.priority === "Medium" ? "bg-amber-500/15 text-amber-400 border-amber-500/20" :
                                                        "bg-emerald-500/15 text-emerald-400 border-emerald-500/20"
                                                }`}>
                                                {r.priority}
                                            </span>
                                            {r.requestType === "Leave" && (
                                                <span className="text-cyan-400 text-xs font-semibold">
                                                    🏖️ {r.leaveType} — {r.leaveDays} day(s)
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-4 text-sm">
                                            {/* Progress indicator */}
                                            <div className="flex items-center gap-1.5">
                                                {[...Array(r.totalLevels || 1)].map((_, lvl) => (
                                                    <div
                                                        key={lvl}
                                                        className={`w-2.5 h-2.5 rounded-full transition-all ${lvl < r.currentLevel - (r.status === "Pending" ? 1 : 0)
                                                            ? "bg-emerald-400"
                                                            : lvl === r.currentLevel - 1 && r.status !== "Approved" && r.status !== "Rejected"
                                                                ? "bg-amber-400 animate-pulse"
                                                                : "bg-gray-600"
                                                            }`}
                                                    ></div>
                                                ))}
                                            </div>
                                            <span className={`transition-transform text-gray-500 ${expandedId === r._id ? 'rotate-180' : ''}`}>▼</span>
                                        </div>
                                    </div>
                                    {r.description && <p className="text-gray-400 text-sm mt-2 ml-8">{r.description}</p>}
                                    <p className="text-gray-500 text-xs mt-2 ml-8">{new Date(r.createdAt).toLocaleString()}</p>
                                </div>

                                {/* Expanded Timeline + Comments */}
                                {expandedId === r._id && (
                                    <div className="px-5 pb-5 border-t border-gray-700/30">
                                        <h4 className="text-sm font-bold text-gray-300 mt-4 mb-4 flex items-center gap-2">
                                            <span>🕐</span> Approval Timeline
                                        </h4>
                                        {r.approvals && r.approvals.length > 0 ? (
                                            <div className="space-y-4 ml-4 border-l-2 border-gray-700/50 pl-6 relative">
                                                {r.approvals.map((a, idx) => (
                                                    <div key={idx} className="relative">
                                                        <div className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 ${a.action === "approved"
                                                            ? "bg-emerald-500 border-emerald-400"
                                                            : "bg-red-500 border-red-400"
                                                            }`}></div>
                                                        <div className="bg-gray-800/50 rounded-xl p-3">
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
                                            <div className="bg-gray-800/50 rounded-xl p-4 text-center">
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
