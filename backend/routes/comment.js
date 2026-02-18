const express = require("express");
const router = express.Router();
const Comment = require("../models/Comment");
const AuditLog = require("../models/AuditLog");
const auth = require("../middleware/auth");
const { emitActivity } = require("../socket");

// GET comments for a request
router.get("/:requestId", auth, async (req, res) => {
    try {
        const comments = await Comment.find({ requestId: req.params.requestId })
            .populate("userId", "name email role")
            .sort({ createdAt: 1 });
        res.json(comments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ADD comment to a request
router.post("/:requestId", auth, async (req, res) => {
    try {
        const { text } = req.body;
        if (!text || !text.trim()) {
            return res.status(400).json({ message: "Comment text is required." });
        }

        const comment = new Comment({
            requestId: req.params.requestId,
            userId: req.user.id,
            text: text.trim()
        });
        await comment.save();

        const populated = await Comment.findById(comment._id)
            .populate("userId", "name email role");

        await AuditLog.log({
            action: "COMMENT_ADD",
            performedBy: req.user.id,
            targetType: "Request",
            targetId: req.params.requestId,
            details: `Comment added on request`
        });

        // Emit real-time event
        const io = req.app.get("io");
        if (io) {
            io.emit("comment:new", { requestId: req.params.requestId, comment: populated });
            emitActivity(io, {
                action: "COMMENT_ADD",
                performedBy: { name: req.user.name },
                details: `commented on a request`,
                createdAt: new Date()
            });
        }

        res.json(populated);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
