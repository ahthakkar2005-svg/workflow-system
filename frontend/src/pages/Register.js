import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api";

function Register() {
    const nav = useNavigate();
    const [form, setForm] = useState({ name: "", email: "", password: "", role: "user" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const register = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await api.post("/auth/register", form);
            nav("/");
        } catch (err) {
            setError(err.response?.data?.message || "Registration failed.");
        } finally {
            setLoading(false);
        }
    };

    const roles = [
        { value: "user", label: "User", icon: "👤", desc: "Submit requests" },
        { value: "approver", label: "Approver", icon: "✅", desc: "Review & approve" },
        { value: "admin", label: "Admin", icon: "👑", desc: "Full access" },
    ];

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#0f172a] overflow-hidden relative">
            {/* Animated Background */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute top-[-5%] right-[-5%] w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[100px] animate-float"></div>
                <div className="absolute bottom-[-10%] left-[-5%] w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[120px] animate-float-slow"></div>
                <div className="absolute top-[50%] left-[30%] w-[250px] h-[250px] bg-cyan-500/10 rounded-full blur-[80px] animate-float" style={{ animationDelay: '3s' }}></div>

                <div className="absolute top-[20%] right-[12%] w-14 h-14 border-2 border-purple-500/20 rounded-lg animate-float rotate-12" style={{ animationDelay: '1s' }}></div>
                <div className="absolute bottom-[25%] left-[8%] w-10 h-10 border-2 border-blue-500/15 rounded-full animate-float-slow"></div>
                <div className="absolute top-[70%] right-[25%] w-16 h-16 border-2 border-pink-500/15 rounded-xl animate-float" style={{ animationDelay: '2s' }}></div>

                <div className="absolute inset-0 opacity-[0.03]" style={{
                    backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
                    backgroundSize: '60px 60px'
                }}></div>
            </div>

            <div className="relative z-10 w-full max-w-md px-4">
                {/* Brand */}
                <div className="text-center mb-8 animate-fade-in-up">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-600 mb-4 shadow-lg shadow-purple-500/30 animate-pulse-glow">
                        <span className="text-3xl">🚀</span>
                    </div>
                    <h1 className="text-4xl font-bold text-gradient mb-2">Join WorkflowPro</h1>
                    <p className="text-gray-400 text-sm">Create your account to get started</p>
                </div>

                {/* Card */}
                <div className="glass rounded-2xl p-8 shadow-2xl animate-fade-in-up glow-purple" style={{ animationDelay: '0.2s' }}>
                    <h2 className="text-2xl font-bold text-white mb-1">Sign Up</h2>
                    <p className="text-gray-400 text-sm mb-6">Fill in your details below</p>

                    {error && (
                        <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl mb-4 text-sm animate-scale-in flex items-center gap-2">
                            <span>⚠️</span> {error}
                        </div>
                    )}

                    <form onSubmit={register} className="space-y-4">
                        <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Full Name</label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">👤</span>
                                <input
                                    name="name"
                                    className="w-full bg-gray-800/50 border border-gray-700 text-white pl-11 pr-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all placeholder-gray-500"
                                    placeholder="John Doe"
                                    value={form.name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.35s' }}>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">📧</span>
                                <input
                                    name="email"
                                    type="email"
                                    className="w-full bg-gray-800/50 border border-gray-700 text-white pl-11 pr-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all placeholder-gray-500"
                                    placeholder="you@example.com"
                                    value={form.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">🔒</span>
                                <input
                                    name="password"
                                    type="password"
                                    className="w-full bg-gray-800/50 border border-gray-700 text-white pl-11 pr-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all placeholder-gray-500"
                                    placeholder="Min. 6 characters"
                                    value={form.password}
                                    onChange={handleChange}
                                    required
                                    minLength={6}
                                />
                            </div>
                        </div>

                        {/* Role Selector Cards */}
                        <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.45s' }}>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Select Role</label>
                            <div className="grid grid-cols-3 gap-2">
                                {roles.map(r => (
                                    <button
                                        key={r.value}
                                        type="button"
                                        onClick={() => setForm({ ...form, role: r.value })}
                                        className={`p-3 rounded-xl border text-center transition-all duration-300 ${form.role === r.value
                                                ? "border-purple-500 bg-purple-500/15 shadow-lg shadow-purple-500/10"
                                                : "border-gray-700 bg-gray-800/30 hover:border-gray-600"
                                            }`}
                                    >
                                        <span className="text-xl block mb-1">{r.icon}</span>
                                        <span className="text-xs font-semibold text-white block">{r.label}</span>
                                        <span className="text-[10px] text-gray-400 block">{r.desc}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-[length:200%_100%] text-white py-3.5 rounded-xl font-semibold hover:shadow-lg hover:shadow-purple-500/25 transition-all duration-500 disabled:opacity-50 animate-gradient group"
                            >
                                <span className="flex items-center justify-center gap-2">
                                    {loading ? (
                                        <><div className="dot-pulse"><span></span><span></span><span></span></div> Creating...</>
                                    ) : (
                                        <>Create Account <span className="group-hover:translate-x-1 transition-transform">→</span></>
                                    )}
                                </span>
                            </button>
                        </div>
                    </form>

                    <div className="mt-6 pt-6 border-t border-gray-700/50 text-center anim-hidden animate-fade-in-up" style={{ animationDelay: '0.6s' }}>
                        <p className="text-gray-400 text-sm">
                            Already have an account?{" "}
                            <Link to="/" className="text-purple-400 hover:text-purple-300 font-semibold transition-colors">
                                Sign in →
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Register;
