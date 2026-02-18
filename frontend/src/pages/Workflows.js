import Layout from "../components/Layout";
import { useEffect, useState } from "react";
import api from "../api";

export default function Workflows() {
    const [workflows, setWorkflows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [steps, setSteps] = useState([{ level: 1, role: "approver", label: "Level 1 Review" }]);
    const [formLoading, setFormLoading] = useState(false);
    const [error, setError] = useState("");

    const fetchWorkflows = () => {
        api.get("/workflow").then(res => {
            setWorkflows(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    };

    useEffect(() => { fetchWorkflows(); }, []);

    const addStep = () => {
        const next = steps.length + 1;
        setSteps([...steps, { level: next, role: "approver", label: `Level ${next} Review` }]);
    };

    const removeStep = (index) => {
        if (steps.length <= 1) return;
        const updated = steps.filter((_, i) => i !== index).map((s, i) => ({ ...s, level: i + 1 }));
        setSteps(updated);
    };

    const updateStep = (index, field, value) => {
        const updated = [...steps];
        updated[index] = { ...updated[index], [field]: value };
        setSteps(updated);
    };

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setFormLoading(true);
        try {
            await api.post("/workflow", { name, description, steps });
            setName("");
            setDescription("");
            setSteps([{ level: 1, role: "approver", label: "Level 1 Review" }]);
            setShowForm(false);
            fetchWorkflows();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to create workflow.");
        } finally {
            setFormLoading(false);
        }
    };

    const deleteWorkflow = async (id) => {
        if (!window.confirm("Delete this workflow?")) return;
        try {
            await api.delete(`/workflow/${id}`);
            fetchWorkflows();
        } catch (err) {
            alert(err.response?.data?.message || "Failed to delete.");
        }
    };

    return (
        <Layout>
            <div className="flex items-center justify-between mb-8 animate-fade-in-up">
                <div>
                    <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                        <span className="text-2xl">⚙️</span> Workflows
                    </h1>
                    <p className="text-gray-400 mt-1 ml-10">Define multi-level approval workflows</p>
                </div>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className={`px-6 py-2.5 rounded-xl font-semibold text-sm transition-all duration-300 ${showForm
                            ? "bg-gray-700 text-gray-300 hover:bg-gray-600"
                            : "bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:shadow-lg hover:shadow-blue-500/25"
                        }`}
                >
                    {showForm ? "✕ Cancel" : "＋ New Workflow"}
                </button>
            </div>

            {/* Create Form */}
            {showForm && (
                <div className="glass rounded-2xl p-8 mb-8 animate-fade-in-down glow-blue">
                    <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                        <span>🆕</span> Create Workflow
                    </h2>
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl mb-4 text-sm animate-scale-in">⚠️ {error}</div>
                    )}
                    <form onSubmit={submit} className="space-y-5">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-300 mb-2">Name *</label>
                                <input
                                    className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder-gray-500"
                                    placeholder="e.g. Purchase Order Approval"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-300 mb-2">Description</label>
                                <input
                                    className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder-gray-500"
                                    placeholder="Brief description"
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                />
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-3">
                                <label className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                                    <span>📊</span> Approval Steps
                                </label>
                                <button type="button" onClick={addStep} className="text-sm text-blue-400 hover:text-blue-300 font-semibold transition-colors flex items-center gap-1">
                                    <span>＋</span> Add Level
                                </button>
                            </div>
                            <div className="space-y-3">
                                {steps.map((step, i) => (
                                    <div key={i} className="flex items-center gap-3 glass-light rounded-xl p-4 anim-hidden animate-fade-in-left" style={{ animationDelay: `${i * 100}ms` }}>
                                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-blue-500/20 flex items-center justify-center">
                                            <span className="text-blue-400 text-sm font-bold">{step.level}</span>
                                        </div>
                                        <input
                                            className="flex-1 bg-gray-800/50 border border-gray-700 text-white px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder-gray-500"
                                            placeholder="Step label"
                                            value={step.label}
                                            onChange={e => updateStep(i, "label", e.target.value)}
                                            required
                                        />
                                        <select
                                            className="bg-gray-800/50 border border-gray-700 text-white px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                                            value={step.role}
                                            onChange={e => updateStep(i, "role", e.target.value)}
                                        >
                                            <option value="approver">Approver</option>
                                            <option value="admin">Admin</option>
                                        </select>
                                        {steps.length > 1 && (
                                            <button type="button" onClick={() => removeStep(i)} className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all flex items-center justify-center text-sm">
                                                ✕
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={formLoading}
                            className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-8 py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-blue-500/25 transition-all disabled:opacity-50 group"
                        >
                            <span className="flex items-center gap-2">
                                {formLoading ? "Creating..." : <>Create Workflow <span className="group-hover:translate-x-1 transition-transform">→</span></>}
                            </span>
                        </button>
                    </form>
                </div>
            )}

            {/* Workflow Cards */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-48 rounded-2xl"></div>)}
                </div>
            ) : workflows.length === 0 && !showForm ? (
                <div className="glass rounded-2xl p-16 text-center animate-scale-in">
                    <span className="text-6xl block mb-4 animate-float" style={{ animationDuration: '3s' }}>⚙️</span>
                    <p className="text-2xl text-white font-bold mb-2">No workflows yet</p>
                    <p className="text-gray-400">Create your first workflow to define approval steps.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {workflows.map((w, i) => (
                        <div key={w._id} className="glass rounded-2xl p-6 card-hover anim-hidden animate-fade-in-up group relative overflow-hidden" style={{ animationDelay: `${i * 100}ms` }}>
                            {/* Decorative element */}
                            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full -translate-y-8 translate-x-8 group-hover:scale-150 transition-transform duration-700"></div>

                            <div className="relative z-10">
                                <div className="flex items-start justify-between mb-3">
                                    <h3 className="text-lg font-bold text-white">{w.name}</h3>
                                    <button
                                        onClick={() => deleteWorkflow(w._id)}
                                        className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100"
                                        title="Delete"
                                    >
                                        🗑️
                                    </button>
                                </div>
                                {w.description && <p className="text-gray-400 text-sm mb-4">{w.description}</p>}

                                {/* Steps visualization */}
                                <div className="space-y-2">
                                    {w.steps?.map((s, si) => (
                                        <div key={si} className="flex items-center gap-3 text-sm">
                                            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-blue-500/20 flex items-center justify-center">
                                                <span className="text-blue-400 text-xs font-bold">{s.level}</span>
                                            </div>
                                            <span className="text-gray-300 flex-1">{s.label}</span>
                                            <span className="text-gray-500 text-xs capitalize px-2 py-0.5 rounded-md bg-gray-800/50">{s.role}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-4 pt-3 border-t border-gray-700/30 flex items-center justify-between">
                                    <p className="text-gray-500 text-xs">
                                        By {w.createdBy?.name || "Unknown"}
                                    </p>
                                    <p className="text-gray-500 text-xs">
                                        {new Date(w.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Layout>
    );
}
