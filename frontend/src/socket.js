import { io } from "socket.io-client";

let socket = null;

export function getSocket() {
    if (socket) return socket;

    const token = localStorage.getItem("token");
    if (!token) return null;

    socket = io("http://localhost:5000", {
        auth: { token },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 10
    });

    socket.on("connect", () => {
        console.log("🔌 Socket connected:", socket.id);
    });

    socket.on("disconnect", () => {
        console.log("🔌 Socket disconnected");
    });

    return socket;
}

export function disconnectSocket() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}
