import { useState, useEffect, useRef } from "react";
import api from "../api";
import { getUser } from "../api";
import { getSocket } from "../socket";

export default function CommentThread({ requestId }) {
    const [comments, setComments] = useState([]);
    const [text, setText] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const bottomRef = useRef(null);
    const user = getUser();

    // Fetch comments
    useEffect(() => {
        if (!requestId) return;
        api.get(`/comment/${requestId}`)
            .then(res => {
                setComments(res.data);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, [requestId]);

    // Real-time comment listener
    useEffect(() => {
        const socket = getSocket();
        if (!socket) return;

        const handler = (data) => {
            if (data.requestId === requestId) {
                setComments(prev => {
                    // Avoid duplicates
                    if (prev.some(c => c._id === data.comment._id)) return prev;
                    return [...prev, data.comment];
                });
            }
        };

        socket.on("comment:new", handler);
        return () => socket.off("comment:new", handler);
    }, [requestId]);

    // Scroll to bottom on new comment
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [comments.length]);

    const submit = async (e) => {
        e.preventDefault();
        if (!text.trim() || sending) return;
        setSending(true);
        try {
            const res = await api.post(`/comment/${requestId}`, { text: text.trim() });
            setComments(prev => {
                if (prev.some(c => c._id === res.data._id)) return prev;
                return [...prev, res.data];
            });
            setText("");
        } catch (err) {
            console.error("Failed to add comment:", err);
        } finally {
            setSending(false);
        }
    };

    const roleColor = {
        admin: "from-purple-500 to-pink-500",
        approver: "from-blue-500 to-cyan-500",
        user: "from-emerald-500 to-green-500"
    };

    return (
        <div className="mt-4">
            <h4 className="text-sm font-bold text-gray-300 mb-3 flex items-center gap-2">
                <span>💬</span> Discussion
                <span className="text-xs text-gray-500 font-normal">({comments.length})</span>
            </h4>

            {loading ? (
                <div className="space-y-2">
                    {[1, 2].map(i => <div key={i} className="skeleton h-12 rounded-xl"></div>)}
                </div>
            ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1 mb-3">
                    {comments.length === 0 && (
                        <p className="text-gray-500 text-xs text-center py-4">No comments yet. Start the conversation!</p>
                    )}
                    {comments.map((c, i) => (
                        <div key={c._id || i} className="flex gap-2.5 comment-slide-in">
                            <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${roleColor[c.userId?.role] || roleColor.user} flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0 mt-0.5`}>
                                {c.userId?.name?.charAt(0)?.toUpperCase() || "?"}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-xs font-semibold text-white">{c.userId?.name || "Unknown"}</span>
                                    <span className="text-[10px] text-gray-500">
                                        {new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-300 mt-0.5 leading-relaxed">{c.text}</p>
                            </div>
                        </div>
                    ))}
                    <div ref={bottomRef} />
                </div>
            )}

            {/* Comment input */}
            <form onSubmit={submit} className="flex gap-2">
                <input
                    className="flex-1 bg-gray-800/50 border border-gray-700 text-white px-3 py-2 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder-gray-500"
                    placeholder="Add a comment..."
                    value={text}
                    onChange={e => setText(e.target.value)}
                />
                <button
                    type="submit"
                    disabled={!text.trim() || sending}
                    className="px-3 py-2 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-400 text-xs font-semibold hover:bg-blue-600/30 transition-all disabled:opacity-30"
                >
                    {sending ? "..." : "Send"}
                </button>
            </form>
        </div>
    );
}
