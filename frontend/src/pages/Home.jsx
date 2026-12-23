import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaGoogle } from "react-icons/fa";
import { ArrowLeft, KeyRound, Lock, Mail, User as UserIcon, X } from "lucide-react";
import ArtifactPanel from "../components/ArtifactPanel";
import ChatArea from "../components/ChatArea";
import Sidebar from "../components/Sidebar";
import api from "../utils/axios";
import { setUserData } from "../redux/user.slice";
import { hardReload } from "../utils/hardReload";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../../firebase";

function Home() {
  const { userData, authChecked } = useSelector((state) => state.user);
  const dispatch = useDispatch();

  // "login" | "signup" | "signup-otp" | "forgot" | "reset-otp"
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [showAuthModal, setShowAuthModal] = useState(false);

  const clearFeedback = () => {
    setError("");
    setInfo("");
  };

  const switchMode = (nextMode) => {
    clearFeedback();
    setMode(nextMode);
  };

  const getErrMsg = (err) =>
    err.response?.data?.message ||
    err.response?.data?.errors &&
      Object.values(err.response.data.errors).flat()[0] ||
    err.message ||
    "Something went wrong. Please try again.";

  const login = async (token) => {
    try {
      const { data } = await api.post("/api/auth/login", { token });
      dispatch(setUserData(data.user));
      setShowAuthModal(false);
      await hardReload();
    } catch (err) {
      setError(getErrMsg(err));
    }
  };

  const handleGoogleLogin = async () => {
    clearFeedback();
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const token = await result.user.getIdToken();
      await login(token);
    } catch (err) {
      setError(getErrMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    clearFeedback();
    setLoading(true);
    try {
      const { data } = await api.post("/api/auth/email-login", {
        email,
        password
      });
      dispatch(setUserData(data.user));
      setShowAuthModal(false);
      setPassword("");
      await hardReload();
    } catch (err) {
      setError(getErrMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignupRequestOtp = async (e) => {
    e.preventDefault();
    clearFeedback();
    setLoading(true);
    try {
      const { data } = await api.post("/api/auth/signup/request-otp", {
        name,
        email,
        password
      });
      setInfo(data.message || "OTP sent to your email.");
      setOtp("");
      setMode("signup-otp");
    } catch (err) {
      setError(getErrMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignupVerifyOtp = async (e) => {
    e.preventDefault();
    clearFeedback();
    setLoading(true);
    try {
      const { data } = await api.post("/api/auth/signup/verify-otp", {
        email,
        otp
      });
      dispatch(setUserData(data.user));
      setShowAuthModal(false);
      setMode("login");
      setOtp("");
      setPassword("");
      await hardReload();
    } catch (err) {
      setError(getErrMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    clearFeedback();
    setLoading(true);
    try {
      const { data } = await api.post("/api/auth/forgot-password", { email });
      setInfo(data.message || "Password reset OTP sent to your email.");
      setOtp("");
      setNewPassword("");
      setMode("reset-otp");
    } catch (err) {
      setError(getErrMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    clearFeedback();
    setLoading(true);
    try {
      const { data } = await api.post("/api/auth/reset-password", {
        email,
        otp,
        newPassword
      });
      setPassword("");
      setOtp("");
      setNewPassword("");
      setInfo(data.message || "Password reset successfully. Please log in.");
      setMode("login");
    } catch (err) {
      setError(getErrMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3.5 py-2.5 text-[13.5px] text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all";

  const primaryBtnClass =
    "w-full py-2.5 rounded-xl text-[13.5px] font-medium text-white bg-gradient-to-br from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-500/20 border-none cursor-pointer transition-all disabled:opacity-60 disabled:cursor-not-allowed";

  return (
    <div className="h-screen flex bg-white text-slate-900 overflow-hidden">
      {!authChecked ? (
        <>
          {/* Sidebar skeleton */}
          <div className="hidden lg:flex w-[270px] h-screen shrink-0 bg-[#f8fafc] border-r border-slate-200 flex-col p-4 gap-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200">
              <div className="h-7 w-7 rounded-lg bg-slate-200 animate-pulse" />
              <div className="h-4 w-28 rounded-md bg-slate-200 animate-pulse" />
            </div>
            <div className="h-10 w-full rounded-xl bg-slate-200/80 animate-pulse" />
            <div className="h-3 w-16 rounded bg-slate-200/70 animate-pulse mt-2" />
            <div className="flex-1 flex flex-col gap-2">
              {[0.9, 0.72, 0.85, 0.65, 0.78].map((w, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-[10px]"
                >
                  <div className="h-7 w-7 rounded-lg bg-slate-200/80 animate-pulse shrink-0" />
                  <div
                    className="h-3.5 rounded bg-slate-200/80 animate-pulse"
                    style={{ width: `${w * 100}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-200 flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-[10px] bg-slate-200 animate-pulse shrink-0" />
              <div className="h-3.5 w-24 rounded bg-slate-200 animate-pulse" />
            </div>
          </div>

          {/* Main chat area skeleton */}
          <div className="flex-1 flex flex-col min-w-0 bg-white">
            <div className="h-14 border-b border-slate-200 px-5 flex items-center gap-3">
              <div className="h-7 w-7 rounded-lg bg-slate-200/80 animate-pulse" />
              <div className="h-4 w-44 rounded-md bg-slate-200/80 animate-pulse" />
              <div className="h-5 w-20 rounded-full bg-slate-100 animate-pulse" />
            </div>

            <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6">
              <img
                src="/smartchat-logo.jpg"
                alt="SmartChat"
                className="h-14 w-14 rounded-2xl object-cover shadow-lg shadow-indigo-500/15 border border-slate-200 animate-pulse"
              />
              <div className="h-5 w-36 rounded-md bg-slate-200 animate-pulse" />
              <div className="h-3.5 w-64 max-w-full rounded bg-slate-100 animate-pulse" />
            </div>

            <div className="border-t border-slate-200 px-4 md:px-6 py-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3">
                <div className="flex gap-2">
                  {[60, 58, 72, 68, 52, 52].map((w, i) => (
                    <div
                      key={i}
                      className="h-7 rounded-full bg-slate-200/80 animate-pulse"
                      style={{ width: w }}
                    />
                  ))}
                </div>
                <div className="h-14 w-full rounded-xl bg-white border border-slate-200/70 animate-pulse" />
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <Sidebar onOpenAuth={() => setShowAuthModal(true)} />
          <ChatArea onRequireAuth={() => setShowAuthModal(true)} />
          <ArtifactPanel />
        </>
      )}

      {authChecked && !userData && showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-[400px] bg-white border border-slate-200 rounded-2xl p-7 shadow-2xl shadow-slate-900/15 flex flex-col gap-4">
            <button
              type="button"
              onClick={() => setShowAuthModal(false)}
              aria-label="Close login modal"
              title="Close"
              className="absolute top-3.5 right-3.5 flex items-center justify-center w-8 h-8 rounded-lg border-none bg-transparent text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer transition-colors"
            >
              <X size={18} />
            </button>
            {/* Logo & Heading */}
            <div className="flex flex-col items-center gap-1.5 text-center">
              <img
                src="/smartchat-logo.jpg"
                alt="SmartChat"
                className="mb-1 h-12 w-12 rounded-2xl object-cover shadow-md shadow-indigo-500/20 border border-slate-200"
              />
              <h2 className="text-[20px] font-semibold text-slate-900 tracking-tight">
                {mode === "login" && "Welcome back"}
                {mode === "signup" && "Create your account"}
                {mode === "signup-otp" && "Verify your email"}
                {mode === "forgot" && "Forgot password?"}
                {mode === "reset-otp" && "Reset password"}
              </h2>
              <p className="text-[13px] text-slate-500">
                {mode === "login" && "Sign in to continue to SmartChat."}
                {mode === "signup" && "We'll send a 6-digit OTP to verify your email."}
                {mode === "signup-otp" && `Enter the 6-digit OTP sent to ${email}`}
                {mode === "forgot" && "Enter your email to receive a reset OTP."}
                {mode === "reset-otp" && `Enter the OTP sent to ${email} and a new password.`}
              </p>
            </div>

            {/* Tabs for Login / Sign Up */}
            {(mode === "login" || mode === "signup") && (
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className={`py-1.5 rounded-lg text-[13px] font-medium border-none cursor-pointer transition-all ${
                    mode === "login"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "bg-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className={`py-1.5 rounded-lg text-[13px] font-medium border-none cursor-pointer transition-all ${
                    mode === "signup"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "bg-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Sign Up
                </button>
              </div>
            )}

            {/* Status Banners */}
            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-[12.5px] text-rose-700">
                {error}
              </div>
            )}
            {info && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-[12.5px] text-emerald-700">
                {info}
              </div>
            )}

            {/* Login Form */}
            {mode === "login" && (
              <form onSubmit={handleEmailLogin} className="flex flex-col gap-3">
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className={inputClass}
                  />
                </div>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className={inputClass}
                  />
                </div>
                <div className="flex justify-end -mt-1">
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-[12px] font-medium text-indigo-600 hover:text-indigo-700 bg-transparent border-none cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <button type="submit" disabled={loading} className={primaryBtnClass}>
                  {loading ? "Signing in..." : "Login with Email"}
                </button>
              </form>
            )}

            {/* Sign Up Form */}
            {mode === "signup" && (
              <form onSubmit={handleSignupRequestOtp} className="flex flex-col gap-3">
                <div className="relative">
                  <UserIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className={inputClass}
                  />
                </div>
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className={inputClass}
                  />
                </div>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create password (min 6 chars)"
                    className={inputClass}
                  />
                </div>
                <button type="submit" disabled={loading} className={primaryBtnClass}>
                  {loading ? "Sending OTP..." : "Send Verification OTP"}
                </button>
              </form>
            )}

            {/* Signup OTP Verification */}
            {mode === "signup-otp" && (
              <form onSubmit={handleSignupVerifyOtp} className="flex flex-col gap-3">
                <div className="relative">
                  <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 6-digit OTP"
                    className={`${inputClass} tracking-[0.35em] font-mono text-center`}
                  />
                </div>
                <button type="submit" disabled={loading || otp.length !== 6} className={primaryBtnClass}>
                  {loading ? "Verifying..." : "Verify & Create Account"}
                </button>
                <div className="flex items-center justify-between text-[12px]">
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 bg-transparent border-none cursor-pointer"
                  >
                    <ArrowLeft size={13} /> Change email
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSignupRequestOtp}
                    className="font-medium text-indigo-600 hover:text-indigo-700 bg-transparent border-none cursor-pointer disabled:opacity-50"
                  >
                    Resend OTP
                  </button>
                </div>
              </form>
            )}

            {/* Forgot Password */}
            {mode === "forgot" && (
              <form onSubmit={handleForgotPassword} className="flex flex-col gap-3">
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Registered email address"
                    className={inputClass}
                  />
                </div>
                <button type="submit" disabled={loading} className={primaryBtnClass}>
                  {loading ? "Sending OTP..." : "Send Reset OTP"}
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="inline-flex items-center justify-center gap-1 text-[12.5px] text-slate-500 hover:text-slate-800 bg-transparent border-none cursor-pointer"
                >
                  <ArrowLeft size={13} /> Back to Login
                </button>
              </form>
            )}

            {/* Reset Password with OTP */}
            {mode === "reset-otp" && (
              <form onSubmit={handleResetPassword} className="flex flex-col gap-3">
                <div className="relative">
                  <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 6-digit OTP"
                    className={`${inputClass} tracking-[0.35em] font-mono text-center`}
                  />
                </div>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className={inputClass}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className={primaryBtnClass}
                >
                  {loading ? "Resetting..." : "Reset Password"}
                </button>
                <div className="flex items-center justify-between text-[12px]">
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 bg-transparent border-none cursor-pointer"
                  >
                    <ArrowLeft size={13} /> Back to Login
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleForgotPassword}
                    className="font-medium text-indigo-600 hover:text-indigo-700 bg-transparent border-none cursor-pointer disabled:opacity-50"
                  >
                    Resend OTP
                  </button>
                </div>
              </form>
            )}

            {/* Google Divider & Button */}
            {(mode === "login" || mode === "signup") && (
              <>
                <div className="flex items-center gap-3 my-0.5">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    or
                  </span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="w-full flex items-center justify-center gap-2.5 py-2.5 rounded-xl text-[13.5px] font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs transition-all duration-150 cursor-pointer disabled:opacity-60"
                >
                  <FaGoogle size={14} className="text-slate-700" />
                  Continue with Google
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Home;
