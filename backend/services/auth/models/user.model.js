import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    firebaseUid: {
      type: String,
      unique: true,
      sparse: true
    },

    name: String,

    email: {
      type: String,
      lowercase: true,
      trim: true,
      index: true
    },

    password: {
      type: String,
      select: false
    },

    avatar: String,

    provider: {
      type: String,
      default: "local"
    },

    isVerified: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

const User = mongoose.model("User", userSchema);
export default User;
