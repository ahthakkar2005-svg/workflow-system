import Layout from "../components/Layout";
import { useEffect, useState } from "react";
import api from "../api";
import { getUser } from "../api";

export default function HolidayCalendar() {
    const [holidays, setHolidays] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAdd, setShowAdd] = useState(false);
    const [newHoliday, setNewHoliday] = useState({ name: "", date: "", type: "National" });
    const [seeding, setSeeding] = useState(false);
    const user = getUser();

    const fetchHolidays = () => {
        api.get("/holiday").then(res => {
            setHolidays(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    };

    useEffect(() => { fetchHolidays(); }, []);

    const addHoliday = async (e) => {
        e.preventDefault();
        try {
            await api.post("/holiday", newHoliday);
            setNewHoliday({ name: "", date: "", type: "National" });
            setShowAdd(false);
            fetchHolidays();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to add holiday");
        }
    };

    const deleteHoliday = async (id) => {
        if (!window.confirm("Delete this holiday?")) return;
        try {
            await api.delete(`/holiday/${id}`);
            fetchHolidays();
        } catch (err) {
            alert("Failed to delete");
        }
    };

    const seedHolidays = async () => {
        setSeeding(true);
        try {
            const res = await api.post("/holiday/seed");
            alert(res.data.message);
            fetchHolidays();
        } catch (err) {
            alert("Failed to seed holidays");
        } finally {
            setSeeding(false);
        }
    };

    const typeConfig = {
        National: { color: "bg-orange-500/15 text-orange-400 border-orange-500/20", icon: "🇮🇳" },
        Regional: { color: "bg-blue-500/15 text-blue-400 border-blue-500/20", icon: "📍" },
        Restricted: { color: "bg-purple-500/15 text-purple-400 border-purple-500/20", icon: "📋" },
        Company: { color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20", icon: "🏢" },
    };

    const now = new Date();
    const upcoming = holidays.filter(h => new Date(h.date) >= now);
    const past = holidays.filter(h => new Date(h.date) < now);

    return (
        <Layout>
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                        <span className="text-2xl">🎉</span> Holiday Calendar
                    </h1>
                    <p className="text-gray-400 mt-1 ml-10">View and manage public holidays</p>
                </div>
                {user?.role === "admin" && (
                    <div className="flex items-center gap-3">
                        <button onClick={seedHolidays} disabled={seeding} className="px-4 py-2.5 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-semibold hover:bg-orange-500/20 transition-all disabled:opacity-50">
                            {seeding ? "Seeding..." : "🌱 Seed Default Holidays"}
                        </button>
                        <button onClick={() => setShowAdd(!showAdd)} className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold hover:shadow-lg transition-all">
                            + Add Holiday
                        </button>
                    </div>
                )}
            </div>

            {/* Add Holiday Form */}
            {showAdd && (
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5 mb-6">
                    <form onSubmit={addHoliday} className="flex items-end gap-4">
                        <div className="flex-1">
                            <label className="block text-xs font-semibold text-gray-400 mb-1.5">Holiday Name</label>
                            <input
                                className="w-full bg-gray-800/50 border border-gray-700 text-white px-3 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                value={newHoliday.name}
                                onChange={e => setNewHoliday({ ...newHoliday, name: e.target.value })}
                                placeholder="e.g. Republic Day"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-400 mb-1.5">Date</label>
                            <input
                                type="date"
                                className="bg-gray-800/50 border border-gray-700 text-white px-3 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                value={newHoliday.date}
                                onChange={e => setNewHoliday({ ...newHoliday, date: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-400 mb-1.5">Type</label>
                            <select
                                className="bg-gray-800/50 border border-gray-700 text-white px-3 py-2.5 rounded-xl text-sm focus:outline-none"
                                value={newHoliday.type}
                                onChange={e => setNewHoliday({ ...newHoliday, type: e.target.value })}
                            >
                                <option value="National">National</option>
                                <option value="Regional">Regional</option>
                                <option value="Restricted">Restricted</option>
                                <option value="Company">Company</option>
                            </select>
                        </div>
                        <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-sm font-semibold hover:bg-emerald-500/30 transition-all">
                            Save
                        </button>
                    </form>
                </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-xl p-4 text-center">
                    <span className="text-2xl font-bold text-white">{holidays.length}</span>
                    <p className="text-xs text-gray-400 mt-1">Total Holidays</p>
                </div>
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-xl p-4 text-center">
                    <span className="text-2xl font-bold text-emerald-400">{upcoming.length}</span>
                    <p className="text-xs text-gray-400 mt-1">Upcoming</p>
                </div>
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-xl p-4 text-center">
                    <span className="text-2xl font-bold text-gray-500">{past.length}</span>
                    <p className="text-xs text-gray-400 mt-1">Past</p>
                </div>
            </div>

            {loading ? (
                <div className="space-y-3">
                    {[...Array(5)].map((_, i) => <div key={i} className="h-16 rounded-2xl bg-gray-800/50 animate-pulse"></div>)}
                </div>
            ) : holidays.length === 0 ? (
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-12 text-center">
                    <span className="text-5xl block mb-3">🎉</span>
                    <p className="text-gray-400 text-lg">No holidays added yet</p>
                    {user?.role === "admin" && <p className="text-gray-500 text-sm mt-2">Click "Seed Default Holidays" to add common Indian holidays</p>}
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Upcoming */}
                    {upcoming.length > 0 && (
                        <div>
                            <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2"><span>✨</span> Upcoming Holidays</h2>
                            <div className="space-y-2">
                                {upcoming.map(h => {
                                    const tc = typeConfig[h.type] || typeConfig.National;
                                    const d = new Date(h.date);
                                    const daysUntil = Math.ceil((d - now) / (1000 * 60 * 60 * 24));
                                    return (
                                        <div key={h._id} className="bg-[#1e293b]/80 border border-gray-700/50 rounded-xl p-4 flex items-center justify-between hover:border-gray-600/50 transition-all">
                                            <div className="flex items-center gap-4">
                                                <div className="text-center min-w-[50px]">
                                                    <p className="text-2xl font-bold text-white">{d.getDate()}</p>
                                                    <p className="text-[10px] text-gray-400 uppercase">{d.toLocaleString("default", { month: "short" })}</p>
                                                </div>
                                                <div>
                                                    <p className="text-white font-semibold">{h.name}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${tc.color}`}>{tc.icon} {h.type}</span>
                                                        <span className="text-[10px] text-gray-500">{d.toLocaleDateString("en-IN", { weekday: "long" })}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-lg">
                                                    {daysUntil === 0 ? "Today!" : daysUntil === 1 ? "Tomorrow" : `In ${daysUntil} days`}
                                                </span>
                                                {user?.role === "admin" && (
                                                    <button onClick={() => deleteHoliday(h._id)} className="text-red-400 hover:text-red-300 text-sm" title="Delete">🗑️</button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Past */}
                    {past.length > 0 && (
                        <div>
                            <h2 className="text-sm font-bold text-gray-400 mb-3 flex items-center gap-2"><span>📅</span> Past Holidays</h2>
                            <div className="space-y-2 opacity-60">
                                {past.map(h => {
                                    const tc = typeConfig[h.type] || typeConfig.National;
                                    const d = new Date(h.date);
                                    return (
                                        <div key={h._id} className="bg-[#1e293b]/50 border border-gray-800 rounded-xl p-3 flex items-center gap-4">
                                            <div className="text-center min-w-[40px]">
                                                <p className="text-lg font-bold text-gray-400">{d.getDate()}</p>
                                                <p className="text-[10px] text-gray-500 uppercase">{d.toLocaleString("default", { month: "short" })}</p>
                                            </div>
                                            <p className="text-gray-400 font-medium text-sm flex-1">{h.name}</p>
                                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${tc.color}`}>{tc.icon} {h.type}</span>
                                            {user?.role === "admin" && (
                                                <button onClick={() => deleteHoliday(h._id)} className="text-red-400/60 hover:text-red-300 text-xs">🗑️</button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </Layout>
    );
}
