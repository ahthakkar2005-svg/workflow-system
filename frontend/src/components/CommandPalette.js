import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function CommandPalette() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [allItems, setAllItems] = useState([]);
    const inputRef = useRef(null);
    const navigate = useNavigate();

    const navItems = [
        { type: "nav", title: "Dashboard", description: "Go to Dashboard", icon: "📊", path: "/dashboard" },
        { type: "nav", title: "Submit Request", description: "Create a new request", icon: "📝", path: "/submit" },
        { type: "nav", title: "My Requests", description: "View your requests", icon: "📋", path: "/my-requests" },
        { type: "nav", title: "Approvals", description: "Review pending items", icon: "✅", path: "/approvals" },
        { type: "nav", title: "Workflows", description: "Manage workflows", icon: "⚙️", path: "/workflows" },
        { type: "nav", title: "User Management", description: "Admin: manage users", icon: "👥", path: "/admin/users" },
        { type: "nav", title: "Audit Logs", description: "Admin: view audit logs", icon: "📜", path: "/admin/audit-logs" },
    ];

    // Fetch data when opened
    useEffect(() => {
        if (!open) return;
        let cancelled = false;

        const fetchAll = async () => {
            try {
                const [reqRes, wfRes] = await Promise.all([
                    api.get("/request").catch(() => ({ data: [] })),
                    api.get("/workflow").catch(() => ({ data: [] }))
                ]);

                if (cancelled) return;

                const requests = reqRes.data.map(r => ({
                    type: "request",
                    title: r.title,
                    description: `${r.status} • ${r.priority} priority`,
                    icon: r.status === "Approved" ? "🟢" : r.status === "Rejected" ? "🔴" : r.status === "In Review" ? "🟣" : "🟡",
                    path: "/my-requests"
                }));

                const workflows = wfRes.data.map(w => ({
                    type: "workflow",
                    title: w.name,
                    description: `${w.steps?.length || 0} approval steps`,
                    icon: "🔄",
                    path: "/workflows"
                }));

                setAllItems([...navItems, ...requests, ...workflows]);
            } catch {
                setAllItems([...navItems]);
            }
        };

        fetchAll();
        inputRef.current?.focus();

        return () => { cancelled = true; };
    }, [open]); // eslint-disable-line

    // Filter results
    useEffect(() => {
        if (!query.trim()) {
            setResults(allItems.slice(0, 10));
        } else {
            const q = query.toLowerCase();
            const filtered = allItems.filter(
                item => item.title.toLowerCase().includes(q) || item.description.toLowerCase().includes(q)
            );
            setResults(filtered.slice(0, 10));
        }
        setSelectedIndex(0);
    }, [query, allItems]);

    // Keyboard shortcut
    useEffect(() => {
        const handler = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "k") {
                e.preventDefault();
                setOpen(prev => !prev);
                setQuery("");
            }
            if (e.key === "Escape") {
                setOpen(false);
            }
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, []);

    const selectItem = useCallback((item) => {
        setOpen(false);
        setQuery("");
        if (item.path) navigate(item.path);
    }, [navigate]);

    // Keyboard navigation
    const handleKeyDown = (e) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSelectedIndex(prev => Math.max(prev - 1, 0));
        } else if (e.key === "Enter" && results[selectedIndex]) {
            selectItem(results[selectedIndex]);
        }
    };

    if (!open) return null;

    const typeLabels = { nav: "Navigation", request: "Requests", workflow: "Workflows" };

    // Group results by type
    const grouped = {};
    results.forEach(item => {
        if (!grouped[item.type]) grouped[item.type] = [];
        grouped[item.type].push(item);
    });

    let flatIndex = 0;

    return (
        <div className="fixed inset-0 z-[9998] flex items-start justify-center pt-[15vh]" onClick={() => setOpen(false)}>
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <div
                className="relative w-full max-w-xl glass rounded-2xl shadow-2xl border border-gray-700/50 overflow-hidden command-palette-in"
                onClick={e => e.stopPropagation()}
            >
                {/* Search Input */}
                <div className="flex items-center gap-3 p-4 border-b border-gray-700/50">
                    <span className="text-gray-400">🔍</span>
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="flex-1 bg-transparent text-white text-sm outline-none placeholder-gray-500"
                        placeholder="Search requests, workflows, pages..."
                    />
                    <kbd className="px-2 py-0.5 rounded text-[10px] font-mono bg-gray-700/50 text-gray-400 border border-gray-600/50">ESC</kbd>
                </div>

                {/* Results */}
                <div className="max-h-[50vh] overflow-y-auto p-2">
                    {results.length === 0 ? (
                        <div className="p-8 text-center">
                            <span className="text-3xl block mb-2">🔍</span>
                            <p className="text-gray-400 text-sm">No results found for "{query}"</p>
                        </div>
                    ) : (
                        Object.entries(grouped).map(([type, items]) => (
                            <div key={type}>
                                <p className="px-3 py-1.5 text-[10px] font-semibold text-gray-500 uppercase tracking-widest">
                                    {typeLabels[type] || type}
                                </p>
                                {items.map((item) => {
                                    const idx = flatIndex++;
                                    return (
                                        <button
                                            key={`${item.type}-${item.title}-${idx}`}
                                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${idx === selectedIndex
                                                    ? "bg-blue-600/20 border border-blue-500/30"
                                                    : "hover:bg-gray-800/50 border border-transparent"
                                                }`}
                                            onClick={() => selectItem(item)}
                                            onMouseEnter={() => setSelectedIndex(idx)}
                                        >
                                            <span className="text-lg">{item.icon}</span>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-white truncate">{item.title}</p>
                                                <p className="text-xs text-gray-500 truncate">{item.description}</p>
                                            </div>
                                            {idx === selectedIndex && (
                                                <kbd className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-gray-700/50 text-gray-400 border border-gray-600/50">↵</kbd>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        ))
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-gray-700/50 px-4 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-3 text-[10px] text-gray-500">
                        <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-gray-700/50 border border-gray-600/50 font-mono">↑↓</kbd> Navigate</span>
                        <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-gray-700/50 border border-gray-600/50 font-mono">↵</kbd> Select</span>
                    </div>
                    <p className="text-[10px] text-gray-500">{results.length} results</p>
                </div>
            </div>
        </div>
    );
}
