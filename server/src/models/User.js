import mongoose from "mongoose";

/**
 * User = a person who logs in.
 * role decides what they are allowed to do:
 *   - customer: owns a wallet, makes transfers
 *   - analyst: reviews flagged transactions / cases
 *   - admin: manages users, freezes accounts, sees everything
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // We store the bcrypt HASH, never the real password.
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["customer", "analyst", "admin"],
      default: "customer",
    },
    status: {
      type: String,
      enum: ["active", "frozen"],
      default: "active",
    },
  },
  { timestamps: true } // adds createdAt & updatedAt automatically
);

// Never send passwordHash to the frontend.
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

export default mongoose.model("User", userSchema);
