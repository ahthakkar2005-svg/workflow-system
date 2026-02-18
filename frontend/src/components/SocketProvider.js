import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { getSocket, disconnectSocket } from "../socket";
import { getUser } from "../api";

const SocketContext = createContext(null);

export function useSocket() {
    return useContext(SocketContext);
}

export default function SocketProvider({ children }) {
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [toasts, setToasts] = useState([]);
    const [activities, setActivities] = useState([]);
    const toastIdRef = useRef(0);
    const user = getUser();

    const addToast = useCallback((toast) => {
        const id = ++toastIdRef.current;
        setToasts((prev) => [...prev, { ...toast, id }]);
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 5000);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    useEffect(() => {
        if (!user) return;

        const socket = getSocket();
        if (!socket) return;

        socket.on("users:online", (users) => {
            setOnlineUsers(users);
        });

        // Only listen for activity events if approver/admin
        if (user.role === "approver" || user.role === "admin") {
            socket.on("activity:new", (activity) => {
                setActivities((prev) => [activity, ...prev].slice(0, 30));
            });
        }

        socket.on("request:new", (data) => {
            if (data.userId?._id !== user.id) {
                addToast({
                    type: "info",
                    title: "New Request",
                    message: `"${data.title}" submitted by ${data.userId?.name || "someone"}`,
                    icon: "📝"
                });
            }
        });

        socket.on("request:approved", (data) => {
            addToast({
                type: "success",
                title: data.fullyApproved ? "🎉 Request Fully Approved!" : "Request Approved",
                message: `"${data.title}" approved by ${data.approvedBy} (Level ${data.level}/${data.totalLevels})`,
                icon: data.fullyApproved ? "🎊" : "✅"
            });
        });

        socket.on("request:rejected", (data) => {
            addToast({
                type: "error",
                title: "Request Rejected",
                message: `"${data.title}" rejected by ${data.rejectedBy}`,
                icon: "❌"
            });
        });

        return () => {
            socket.off("users:online");
            socket.off("activity:new");
            socket.off("request:new");
            socket.off("request:approved");
            socket.off("request:rejected");
        };
    }, [user, addToast]);

    // Cleanup on unmount
    useEffect(() => {
        return () => disconnectSocket();
    }, []);

    return (
        <SocketContext.Provider value={{ onlineUsers, toasts, removeToast, addToast, activities, setActivities }}>
            {children}
        </SocketContext.Provider>
    );
}
