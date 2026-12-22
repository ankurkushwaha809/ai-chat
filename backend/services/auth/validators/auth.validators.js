import { z } from "zod";

export const loginSchema = z.object({
  token: z.string().min(1, "token is required")
});

export const emailLoginSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters")
});

export const signupRequestOtpSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  email: z.string().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters")
});

export const signupVerifyOtpSchema = z.object({
  email: z.string().email("Valid email is required"),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be a 6-digit code")
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Valid email is required")
});

export const resetPasswordSchema = z.object({
  email: z.string().email("Valid email is required"),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be a 6-digit code"),
  newPassword: z.string().min(6, "Password must be at least 6 characters")
});

export const updateNameSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60)
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6, "New password must be at least 6 characters")
});
