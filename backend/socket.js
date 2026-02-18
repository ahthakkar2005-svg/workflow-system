const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

// userId -> Set of socketIds (one user can have multiple tabs)
const onlineUsers = new Map();

function initSocket(server) {
    const io = new Server(server, {
        cors: { origin: "*", methods: ["GET", "POST", "PUT", "DELETE"] }
    });

    // JWT auth middleware
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token;
        if (!token) return next(new Error("No token"));
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
            socket.user = decoded;
            next();
        } catch {
            next(new Error("Invalid token"));
        }
    });

    io.on("connection", (socket) => {
        const userId = socket.user.id;
        const userName = socket.user.name;

        // Track presence
        if (!onlineUsers.has(userId)) {
            onlineUsers.set(userId, { name: userName, role: socket.user.role, sockets: new Set() });
        }
        onlineUsers.get(userId).sockets.add(socket.id);

        // Join personal room
        socket.join(`user:${userId}`);

        // Join role-based room (for role-restricted broadcasts)
        socket.join(`role:${socket.user.role}`);

        // Broadcast updated online users
        broadcastOnlineUsers(io);

        socket.on("disconnect", () => {
            const entry = onlineUsers.get(userId);
            if (entry) {
                entry.sockets.delete(socket.id);
                if (entry.sockets.size === 0) onlineUsers.delete(userId);
            }
            broadcastOnlineUsers(io);
        });
    });

    return io;
}

function broadcastOnlineUsers(io) {
    const users = [];
    for (const [id, data] of onlineUsers) {
        users.push({ id, name: data.name, role: data.role });
    }
    io.emit("users:online", users);
}

// Helper: emit to a specific user
function emitToUser(io, userId, event, data) {
    io.to(`user:${userId}`).emit(event, data);
}

// Helper: emit activity only to approver + admin roles
function emitActivity(io, activity) {
    io.to("role:approver").to("role:admin").emit("activity:new", activity);
}

module.exports = { initSocket, emitToUser, emitActivity };
