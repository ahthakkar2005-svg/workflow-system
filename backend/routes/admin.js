const express = require("express");
const router = express.Router();
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const Request = require("../models/Request");
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");

// GET ALL USERS (admin only)
router.get("/users", auth, roleCheck("admin"), async (req, res) => {
    try {
        const users = await User.find().select("-password").sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// UPDATE USER ROLE (admin only)
router.put("/users/:id/role", auth, roleCheck("admin"), async (req, res) => {
    try {
        const { role } = req.body;
        if (!["user", "approver", "admin"].includes(role)) {
            return res.status(400).json({ message: "Invalid role." });
        }

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { role },
            { new: true }
        ).select("-password");

        if (!user) return res.status(404).json({ message: "User not found." });

        await AuditLog.log({
            action: "USER_ROLE_UPDATE",
            performedBy: req.user.id,
            targetType: "User",
            targetId: user._id,
            details: `Role updated to "${role}" for user "${user.name}"`
        });

        res.json(user);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET AUDIT LOGS (admin only)
router.get("/audit-logs", auth, roleCheck("admin"), async (req, res) => {
    try {
        const { action, page = 1, limit = 50 } = req.query;
        const query = {};
        if (action) query.action = action;

        const logs = await AuditLog.find(query)
            .populate("performedBy", "name email")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await AuditLog.countDocuments(query);

        res.json({ logs, total, page: parseInt(page), pages: Math.ceil(total / limit) });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET DASHBOARD STATS (admin only)
router.get("/stats", auth, roleCheck("admin"), async (req, res) => {
    try {
        const [totalRequests, pending, approved, rejected, inReview, totalUsers, totalLogs] =
            await Promise.all([
                Request.countDocuments(),
                Request.countDocuments({ status: "Pending" }),
                Request.countDocuments({ status: "Approved" }),
                Request.countDocuments({ status: "Rejected" }),
                Request.countDocuments({ status: "In Review" }),
                User.countDocuments(),
                AuditLog.countDocuments()
            ]);

        const recentActivity = await AuditLog.find()
            .populate("performedBy", "name")
            .sort({ createdAt: -1 })
            .limit(10);

        res.json({
            totalRequests, pending, approved, rejected, inReview,
            totalUsers, totalLogs, recentActivity
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
