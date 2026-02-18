const express = require("express");
const router = express.Router();
const AuditLog = require("../models/AuditLog");
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");

// GET latest activity feed (approver/admin only)
router.get("/", auth, roleCheck("approver", "admin"), async (req, res) => {
    try {
        const activities = await AuditLog.find()
            .populate("performedBy", "name email role")
            .sort({ createdAt: -1 })
            .limit(20);
        res.json(activities);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
