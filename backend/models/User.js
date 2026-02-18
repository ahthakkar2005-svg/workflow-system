const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ["user", "approver", "admin"],
    default: "user"
  },
  department: { type: String, default: "General", trim: true },
  designation: { type: String, default: "Employee", trim: true },
  salary: { type: Number, default: 50000 },
  joiningDate: { type: Date, default: Date.now },
  leaveBalance: {
    casual: { type: Number, default: 12 },
    sick: { type: Number, default: 10 },
    earned: { type: Number, default: 15 }
  }
}, { timestamps: true });

module.exports = mongoose.model("User", UserSchema);
