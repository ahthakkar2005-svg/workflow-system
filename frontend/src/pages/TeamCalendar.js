import Layout from "../components/Layout";
import { useEffect, useState } from "react";
import api from "../api";

export default function TeamCalendar() {
    const [requests, setRequests] = useState([]);
    const [holidays, setHolidays] = useState([]);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [loading, setLoading] = useState(true);
    const [selectedDay, setSelectedDay] = useState(null);

    useEffect(() => {
        Promise.all([
            api.get("/request"),
            api.get("/holiday")
        ]).then(([reqRes, holRes]) => {
            setRequests(reqRes.data.filter(r => r.requestType === "Leave" && r.status === "Approved"));
            setHolidays(holRes.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, []);

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthName = currentMonth.toLocaleString("default", { month: "long", year: "numeric" });

    // Build leave map: date → [{ name, leaveType, status }]
    const leaveMap = {};
    requests.forEach(r => {
        if (!r.leaveStartDate || !r.leaveEndDate) return;
        const start = new Date(r.leaveStartDate);
        const end = new Date(r.leaveEndDate);
        const d = new Date(start);
        while (d <= end) {
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            if (!leaveMap[key]) leaveMap[key] = [];
            leaveMap[key].push({
                name: r.userId?.name || "Unknown",
                leaveType: r.leaveType,
                title: r.title,
                ticketNumber: r.ticketNumber
            });
            d.setDate(d.getDate() + 1);
        }
    });

    // Holiday map
    const holidayMap = {};
    holidays.forEach(h => {
        const d = new Date(h.date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        holidayMap[key] = h.name;
    });

    const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
    const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

    const days = [];
    for (let i = 0; i < firstDay; i++) {
        days.push(<div key={`empty-${i}`} className="h-28 bg-gray-900/30 rounded-lg"></div>);
    }
    for (let day = 1; day <= daysInMonth; day++) {
        const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const leaves = leaveMap[key] || [];
        const holiday = holidayMap[key];
        const isToday = new Date().getFullYear() === year && new Date().getMonth() === month && new Date().getDate() === day;
        const isWeekend = new Date(year, month, day).getDay() === 0 || new Date(year, month, day).getDay() === 6;
        const isSelected = selectedDay === key;

        days.push(
            <div
                key={day}
                onClick={() => setSelectedDay(isSelected ? null : key)}
                className={`h-28 rounded-lg p-2 cursor-pointer transition-all border ${isSelected ? "border-blue-500/50 bg-blue-500/10" :
                        holiday ? "border-orange-500/20 bg-orange-500/5" :
                            isToday ? "border-blue-500/30 bg-blue-500/5" :
                                isWeekend ? "border-gray-800 bg-gray-900/50" :
                                    "border-gray-800/50 bg-[#1e293b]/50 hover:border-gray-700"
                    }`}
            >
                <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-bold ${isToday ? "text-blue-400" : isWeekend ? "text-gray-600" : "text-gray-400"}`}>
                        {day}
                    </span>
                    {holiday && <span className="text-[8px] text-orange-400 font-semibold truncate max-w-[80px]">🎉 {holiday}</span>}
                </div>
                <div className="space-y-0.5 overflow-hidden">
                    {leaves.slice(0, 3).map((l, i) => (
                        <div key={i} className="flex items-center gap-1 text-[10px]">
                            <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${l.leaveType === "Sick" ? "bg-orange-400" :
                                    l.leaveType === "Casual" ? "bg-cyan-400" :
                                        l.leaveType === "Earned" ? "bg-purple-400" : "bg-gray-400"
                                }`}></div>
                            <span className="text-gray-300 truncate">{l.name}</span>
                        </div>
                    ))}
                    {leaves.length > 3 && (
                        <span className="text-[9px] text-gray-500">+{leaves.length - 3} more</span>
                    )}
                </div>
            </div>
        );
    }

    // Count stats
    const today = new Date().toISOString().split("T")[0];
    const onLeaveToday = leaveMap[today]?.length || 0;
    const upcomingHolidays = holidays.filter(h => new Date(h.date) > new Date()).length;

    return (
        <Layout>
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <span className="text-2xl">📅</span> Team Calendar
                </h1>
                <p className="text-gray-400 mt-1 ml-10">View who's on leave and upcoming holidays</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-xl p-4 text-center">
                    <span className="text-2xl font-bold text-red-400">{onLeaveToday}</span>
                    <p className="text-xs text-gray-400 mt-1">On Leave Today</p>
                </div>
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-xl p-4 text-center">
                    <span className="text-2xl font-bold text-white">{requests.length}</span>
                    <p className="text-xs text-gray-400 mt-1">Total Approved Leaves</p>
                </div>
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-xl p-4 text-center">
                    <span className="text-2xl font-bold text-orange-400">{upcomingHolidays}</span>
                    <p className="text-xs text-gray-400 mt-1">Upcoming Holidays</p>
                </div>
            </div>

            {/* Calendar Header */}
            <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-5">
                    <button onClick={prevMonth} className="px-4 py-2 rounded-xl bg-gray-800/50 border border-gray-700/50 text-gray-400 hover:text-white transition-all text-sm">◀ Previous</button>
                    <h2 className="text-xl font-bold text-white">{monthName}</h2>
                    <button onClick={nextMonth} className="px-4 py-2 rounded-xl bg-gray-800/50 border border-gray-700/50 text-gray-400 hover:text-white transition-all text-sm">Next ▶</button>
                </div>

                {/* Day headers */}
                <div className="grid grid-cols-7 gap-2 mb-2">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
                        <div key={d} className="text-center text-xs text-gray-500 font-semibold uppercase tracking-wider py-2">{d}</div>
                    ))}
                </div>

                {loading ? (
                    <div className="grid grid-cols-7 gap-2">
                        {[...Array(35)].map((_, i) => <div key={i} className="h-28 rounded-lg bg-gray-800/50 animate-pulse"></div>)}
                    </div>
                ) : (
                    <div className="grid grid-cols-7 gap-2">{days}</div>
                )}

                {/* Legend */}
                <div className="flex items-center gap-5 mt-5 pt-4 border-t border-gray-700/50">
                    <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-cyan-400"></div><span className="text-[11px] text-gray-400">Casual</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-orange-400"></div><span className="text-[11px] text-gray-400">Sick</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-purple-400"></div><span className="text-[11px] text-gray-400">Earned</span></div>
                    <div className="flex items-center gap-1.5"><span className="text-xs">🎉</span><span className="text-[11px] text-gray-400">Holiday</span></div>
                    <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded border-2 border-blue-500/50"></div><span className="text-[11px] text-gray-400">Today</span></div>
                </div>
            </div>

            {/* Selected day detail */}
            {selectedDay && (leaveMap[selectedDay]?.length > 0 || holidayMap[selectedDay]) && (
                <div className="mt-5 bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                    <h3 className="text-sm font-bold text-white mb-3">
                        📋 {new Date(selectedDay).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                    </h3>
                    {holidayMap[selectedDay] && (
                        <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-3 mb-3 text-xs text-orange-400 font-semibold">
                            🎉 Holiday: {holidayMap[selectedDay]}
                        </div>
                    )}
                    {(leaveMap[selectedDay] || []).map((l, i) => (
                        <div key={i} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0">
                            <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold text-white ${l.leaveType === "Sick" ? "bg-orange-500/30" :
                                        l.leaveType === "Casual" ? "bg-cyan-500/30" : "bg-purple-500/30"
                                    }`}>{l.name?.charAt(0)}</div>
                                <div>
                                    <p className="text-white text-sm font-semibold">{l.name}</p>
                                    <p className="text-gray-500 text-xs">{l.leaveType} Leave • {l.ticketNumber}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Layout>
    );
}
