import Layout from "../../components/Layout";
import { useEffect, useState } from "react";
import api from "../../api";

export default function UserManagement() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [success, setSuccess] = useState("");

    const fetchUsers = () => {
        api.get("/admin/users").then(res => {
            setUsers(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    };

    useEffect(() => { fetchUsers(); }, []);

    const updateRole = async (userId, newRole) => {
        try {
            await api.put(`/admin/users/${userId}/role`, { role: newRole });
            setSuccess("Role updated successfully!");
            setTimeout(() => setSuccess(""), 3000);
            fetchUsers();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to update role.");
        }
    };

    const roleConfig = {
        admin: { color: "bg-purple-500/15 text-purple-400 border-purple-500/20", icon: "👑" },
        approver: { color: "bg-blue-500/15 text-blue-400 border-blue-500/20", icon: "✅" },
        user: { color: "bg-gray-500/15 text-gray-400 border-gray-500/20", icon: "👤" },
    };

    return (
        <Layout>
            <div className="mb-8 animate-fade-in-up">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <span className="text-2xl">👥</span> User Management
                </h1>
                <p className="text-gray-400 mt-1 ml-10">Manage user accounts and permissions</p>
            </div>

            {success && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-5 py-3 rounded-xl mb-6 text-sm font-medium animate-scale-in flex items-center gap-2">
                    <span>✅</span> {success}
                </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mb-8">
                {[
                    { label: "Total Users", count: users.length, icon: "👥", gradient: "from-blue-600/20 to-indigo-600/20", border: "border-blue-500/20" },
                    { label: "Approvers", count: users.filter(u => u.role === "approver").length, icon: "✅", gradient: "from-emerald-600/20 to-green-600/20", border: "border-emerald-500/20" },
                    { label: "Admins", count: users.filter(u => u.role === "admin").length, icon: "👑", gradient: "from-purple-600/20 to-pink-600/20", border: "border-purple-500/20" },
                ].map((stat, i) => (
                    <div
                        key={i}
                        className={`bg-gradient-to-br ${stat.gradient} border ${stat.border} rounded-2xl p-5 anim-hidden animate-fade-in-up`}
                        style={{ animationDelay: `${i * 100}ms` }}
                    >
                        <span className="text-2xl">{stat.icon}</span>
                        <p className="text-3xl font-bold text-white mt-2">{stat.count}</p>
                        <p className="text-gray-400 text-sm">{stat.label}</p>
                    </div>
                ))}
            </div>

            {loading ? (
                <div className="space-y-3">
                    {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-20 rounded-xl"></div>)}
                </div>
            ) : (
                <div className="glass rounded-2xl overflow-hidden animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-gray-700 bg-gray-800/30">
                                <th className="py-4 px-6 text-gray-500 text-xs font-semibold uppercase tracking-wider">User</th>
                                <th className="py-4 px-6 text-gray-500 text-xs font-semibold uppercase tracking-wider">Email</th>
                                <th className="py-4 px-6 text-gray-500 text-xs font-semibold uppercase tracking-wider">Role</th>
                                <th className="py-4 px-6 text-gray-500 text-xs font-semibold uppercase tracking-wider">Change Role</th>
                                <th className="py-4 px-6 text-gray-500 text-xs font-semibold uppercase tracking-wider">Joined</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((u, i) => {
                                const rc = roleConfig[u.role] || roleConfig.user;
                                return (
                                    <tr
                                        key={u._id}
                                        className="border-b border-gray-700/30 hover:bg-gray-800/30 transition-all anim-hidden animate-fade-in-up"
                                        style={{ animationDelay: `${400 + i * 60}ms` }}
                                    >
                                        <td className="py-4 px-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-bold shadow-md">
                                                    {u.name?.charAt(0)?.toUpperCase() || "U"}
                                                </div>
                                                <span className="text-white font-medium">{u.name}</span>
                                            </div>
                                        </td>
                                        <td className="py-4 px-6 text-gray-300">{u.email}</td>
                                        <td className="py-4 px-6">
                                            <span className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize border ${rc.color} inline-flex items-center gap-1.5`}>
                                                <span>{rc.icon}</span> {u.role}
                                            </span>
                                        </td>
                                        <td className="py-4 px-6">
                                            <select
                                                className="bg-gray-800/50 border border-gray-700 text-white px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition"
                                                value={u.role}
                                                onChange={e => updateRole(u._id, e.target.value)}
                                            >
                                                <option value="user">👤 User</option>
                                                <option value="approver">✅ Approver</option>
                                                <option value="admin">👑 Admin</option>
                                            </select>
                                        </td>
                                        <td className="py-4 px-6 text-gray-500 text-sm">
                                            {new Date(u.createdAt).toLocaleDateString()}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </Layout>
    );
}
