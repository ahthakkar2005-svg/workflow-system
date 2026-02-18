const mongoose = require("mongoose");

const AuditLogSchema = new mongoose.Schema({
    action: {
        type: String,
        required: true,
        enum: [
            "USER_REGISTER", "USER_LOGIN",
            "REQUEST_CREATE", "REQUEST_APPROVE", "REQUEST_REJECT",
            "WORKFLOW_CREATE", "WORKFLOW_DELETE",
            "USER_ROLE_UPDATE",
            "COMMENT_ADD"
        ]
    },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    targetType: { type: String, enum: ["User", "Request", "Workflow"] },
    targetId: { type: mongoose.Schema.Types.ObjectId },
    details: { type: String, default: "" },
    ipAddress: { type: String, default: "" }
}, { timestamps: true });

// Static helper
AuditLogSchema.statics.log = async function (data) {
    return this.create(data);
};

module.exports = mongoose.model("AuditLog", AuditLogSchema);
