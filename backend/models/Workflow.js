const mongoose = require("mongoose");

const StepSchema = new mongoose.Schema({
    level: { type: Number, required: true },
    role: { type: String, required: true },
    label: { type: String, required: true }
}, { _id: false });

const WorkflowSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    steps: { type: [StepSchema], required: true, validate: v => v.length > 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

module.exports = mongoose.model("Workflow", WorkflowSchema);
