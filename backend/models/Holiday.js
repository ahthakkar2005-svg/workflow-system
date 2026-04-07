const mongoose = require("mongoose");

const HolidaySchema = new mongoose.Schema({
    name: { type: String, required: true },
    date: { type: Date, required: true },
    type: { type: String, enum: ["National", "Regional", "Restricted", "Company"], default: "National" },
    year: { type: Number, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

HolidaySchema.index({ date: 1 }, { unique: true });

module.exports = mongoose.model("Holiday", HolidaySchema);
