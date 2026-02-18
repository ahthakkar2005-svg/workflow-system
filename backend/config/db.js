const mongoose = require("mongoose");

module.exports = async () => {
  try {
    const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/workflow";
    await mongoose.connect(uri);
    console.log("MongoDB Connected");
  } catch (err) {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  }
};
