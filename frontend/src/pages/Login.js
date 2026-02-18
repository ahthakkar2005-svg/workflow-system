import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api";

function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email, password });
      localStorage.setItem("token", res.data.token);
      nav("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f172a] overflow-hidden relative">
      {/* Animated Background Shapes */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Large gradient orbs */}
        <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[100px] animate-float"></div>
        <div className="absolute bottom-[-10%] right-[-5%] w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[120px] animate-float-slow"></div>
        <div className="absolute top-[40%] right-[20%] w-[300px] h-[300px] bg-pink-500/10 rounded-full blur-[80px] animate-float" style={{ animationDelay: '2s' }}></div>

        {/* Floating geometric shapes */}
        <div className="absolute top-[15%] left-[10%] w-16 h-16 border-2 border-blue-500/20 rounded-lg animate-float rotate-45" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-[25%] right-[15%] w-12 h-12 border-2 border-purple-500/20 rounded-full animate-float-slow" style={{ animationDelay: '0.5s' }}></div>
        <div className="absolute bottom-[20%] left-[15%] w-20 h-20 border-2 border-cyan-500/15 rounded-xl animate-float" style={{ animationDelay: '3s' }}></div>
        <div className="absolute bottom-[30%] right-[10%] w-10 h-10 bg-blue-500/10 rounded-lg animate-float rotate-12" style={{ animationDelay: '1.5s' }}></div>
        <div className="absolute top-[60%] left-[5%] w-8 h-8 border-2 border-indigo-500/15 rounded-full animate-float-slow" style={{ animationDelay: '2.5s' }}></div>
        <div className="absolute top-[10%] right-[30%] w-6 h-6 bg-purple-500/15 rounded-full animate-float" style={{ animationDelay: '4s' }}></div>

        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }}></div>
      </div>

      <div className="relative z-10 w-full max-w-md px-4">
        {/* Brand */}
        <div className="text-center mb-8 animate-fade-in-up">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 mb-4 shadow-lg shadow-blue-500/30 animate-pulse-glow">
            <span className="text-3xl">⚡</span>
          </div>
          <h1 className="text-4xl font-bold text-gradient mb-2">WorkflowPro</h1>
          <p className="text-gray-400 text-sm">Smart Workflow & Approval Automation</p>
        </div>

        {/* Card */}
        <div className="glass rounded-2xl p-8 shadow-2xl animate-fade-in-up glow-blue" style={{ animationDelay: '0.2s' }}>
          <h2 className="text-2xl font-bold text-white mb-1">Welcome back</h2>
          <p className="text-gray-400 text-sm mb-6">Sign in to your account to continue</p>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl mb-4 text-sm animate-scale-in flex items-center gap-2">
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={login} className="space-y-5">
            <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email Address</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">📧</span>
                <input
                  type="email"
                  className="w-full bg-gray-800/50 border border-gray-700 text-white pl-11 pr-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all placeholder-gray-500"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">🔒</span>
                <input
                  type="password"
                  className="w-full bg-gray-800/50 border border-gray-700 text-white pl-11 pr-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all placeholder-gray-500"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
              <button
                type="submit"
                disabled={loading}
                className="w-full relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 bg-[length:200%_100%] text-white py-3.5 rounded-xl font-semibold hover:shadow-lg hover:shadow-blue-500/25 transition-all duration-500 disabled:opacity-50 animate-gradient group"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {loading ? (
                    <>
                      <div className="dot-pulse"><span></span><span></span><span></span></div>
                      Signing in...
                    </>
                  ) : (
                    <>Sign In <span className="group-hover:translate-x-1 transition-transform">→</span></>
                  )}
                </span>
              </button>
            </div>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-700/50 text-center anim-hidden animate-fade-in-up" style={{ animationDelay: '0.6s' }}>
            <p className="text-gray-400 text-sm">
              Don't have an account?{" "}
              <Link to="/register" className="text-blue-400 hover:text-blue-300 font-semibold transition-colors">
                Create one →
              </Link>
            </p>
          </div>
        </div>

        {/* Bottom badge */}
        <div className="text-center mt-6 anim-hidden animate-fade-in-up" style={{ animationDelay: '0.7s' }}>
          <p className="text-gray-600 text-xs flex items-center justify-center gap-1">
            🔐 Secured with JWT Authentication
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
