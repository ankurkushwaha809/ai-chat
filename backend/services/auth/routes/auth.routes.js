import express from "express";

import {
  changePassword,
  deleteAccount,
  emailLogin,
  forgotPassword,
  login,
  logout,
  resetPassword,
  signupRequestOtp,
  signupVerifyOtp,
  updateName
} from "../controllers/auth.controllers.js";
import { validate } from "../../../shared/validation/validate.js";
import {
  changePasswordSchema,
  emailLoginSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupRequestOtpSchema,
  signupVerifyOtpSchema,
  updateNameSchema
} from "../validators/auth.validators.js";

const router = express.Router();

router.post("/login", validate(loginSchema), login);
router.post("/email-login", validate(emailLoginSchema), emailLogin);
router.post("/signup/request-otp", validate(signupRequestOtpSchema), signupRequestOtp);
router.post("/signup/verify-otp", validate(signupVerifyOtpSchema), signupVerifyOtp);
router.post("/forgot-password", validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", validate(resetPasswordSchema), resetPassword);
router.patch("/update-name", validate(updateNameSchema), updateName);
router.patch("/change-password", validate(changePasswordSchema), changePassword);
router.delete("/delete-account", deleteAccount);
router.get("/logout", logout);

export default router;
