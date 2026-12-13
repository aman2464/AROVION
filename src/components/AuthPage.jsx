import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import {
  Mail,
  Lock,
  User,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
} from "lucide-react";

const RESEND_OTP_SECONDS = 10;

function getAuthRedirectUrl() {
  return window.location.origin;
}

function getPasswordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1)
    return {
      label: "Weak",
      color: "bg-red-500",
      text: "text-red-400",
      width: "25%",
    };
  if (score === 2)
    return {
      label: "Fair",
      color: "bg-amber-500",
      text: "text-amber-400",
      width: "50%",
    };
  if (score === 3)
    return {
      label: "Good",
      color: "bg-lime-500",
      text: "text-lime-400",
      width: "75%",
    };
  return {
    label: "Strong",
    color: "bg-emerald-500",
    text: "text-emerald-400",
    width: "100%",
  };
}

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState("login"); // login | register | forgot
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  const [resendingOtp, setResendingOtp] = useState(false);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState(() => {
    const hashParams = new URLSearchParams(
      window.location.hash.replace(/^#/, "")
    );
    const queryParams = new URLSearchParams(window.location.search);
    const oauthError =
      hashParams.get("error_description") ||
      queryParams.get("error_description") ||
      hashParams.get("error") ||
      queryParams.get("error");

    return oauthError
      ? decodeURIComponent(oauthError.replace(/\+/g, " "))
      : "";
  });
  const [successMsg, setSuccessMsg] = useState("");

  const strength = getPasswordStrength(password);

  useEffect(() => {
    const hasOAuthError =
      window.location.hash.includes("error") ||
      window.location.search.includes("error");
    if (hasOAuthError) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setInterval(() => {
      setResendTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [resendTimer]);

  const sendRegistrationOtp = async (isResend = false) => {
    const cleanEmail = email.trim();
    const cleanName = fullName.trim();

    if (!cleanName || !cleanEmail || password.length < 6) {
      setError("Enter your name, valid email, and password (6+ chars) first.");
      return;
    }

    setError("");
    setSuccessMsg("");
    if (isResend) {
      setResendingOtp(true);
    } else {
      setLoading(true);
    }

    try {
      const redirectUrl = getAuthRedirectUrl();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: { full_name: cleanName },
        },
      });
      if (signUpError) throw signUpError;

      if (data?.user && data?.session) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          full_name: cleanName,
        });
        onAuthSuccess?.(data.user);
        return;
      }

      setOtpSent(true);
      setResendTimer(RESEND_OTP_SECONDS);
      setSuccessMsg(
        isResend
          ? `A new OTP was sent to ${cleanEmail}.`
          : `OTP sent to ${cleanEmail}. Enter the verification code below.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setResendingOtp(false);
    }
  };

  const verifyRegistrationOtp = async () => {
    const cleanEmail = email.trim();
    const cleanName = fullName.trim();
    const token = otpCode.trim();

    if (!token) {
      setError("Please enter the OTP sent to your email.");
      return;
    }

    setError("");
    setSuccessMsg("");
    setLoading(true);

    try {
      let { data, error: otpError } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token,
        type: "signup",
      });

      if (otpError) {
        const retry = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token,
          type: "email",
        });
        data = retry.data;
        otpError = retry.error;
      }

      if (otpError) throw otpError;

      if (data?.user) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          full_name: cleanName,
        });
      }

      setOtpSent(false);
      setOtpCode("");
      setPassword("");
      onAuthSuccess?.(data?.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setSuccessMsg("");
    setGoogleLoading(true);
    try {
      const redirectTo = getAuthRedirectUrl();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) throw error;
    } catch (err) {
      setError(err.message);
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (mode === "register") {
      if (!otpSent) {
        await sendRegistrationOtp(false);
      } else {
        await verifyRegistrationOtp();
      }
      return;
    }

    setLoading(true);
    try {
      const redirectUrl = getAuthRedirectUrl();

      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: redirectUrl,
          }
        );
        if (error) throw error;
        setSuccessMsg(
          "Password reset link sent! Click the link in your email to set a new password."
        );
      } else if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        onAuthSuccess?.(data.user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#04091a] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-slate-900/80 border border-slate-800 rounded-3xl p-8 shadow-2xl">
        <div className="flex flex-col items-center mb-6">
          <img
            src="/logo.png"
            alt="AROVION"
            className="w-20 h-20 object-contain mb-2 rounded-xl"
          />
          <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-300 to-emerald-400 bg-clip-text text-transparent">
            {mode === "login"
              ? "Welcome Back"
              : mode === "register"
              ? "Create AROVION Account"
              : "Reset Password"}
          </h1>
          <p className="text-sm text-slate-400 mt-1 text-center">
            {mode === "login"
              ? "Sign in to access your personalized health dashboard"
              : mode === "register"
              ? "Verify your email with OTP to start your wellness journey"
              : "Enter your email and we'll send a reset link"}
          </p>
        </div>

        {mode !== "forgot" && (
          <>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm flex items-center justify-center gap-3 transition mb-5 cursor-pointer disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              Continue with Google
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="h-px bg-slate-800 flex-1" />
              <span className="text-xs text-slate-500 uppercase">
                or use email
              </span>
              <div className="h-px bg-slate-800 flex-1" />
            </div>

            <div className="grid grid-cols-2 bg-slate-950 p-1 rounded-xl mb-5 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setOtpSent(false);
                  setOtpCode("");
                  setResendTimer(0);
                  setError("");
                  setSuccessMsg("");
                }}
                className={`py-2.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  mode === "login"
                    ? "bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setOtpSent(false);
                  setOtpCode("");
                  setResendTimer(0);
                  setError("");
                  setSuccessMsg("");
                }}
                className={`py-2.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  mode === "register"
                    ? "bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Register
              </button>
            </div>
          </>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/40 text-red-300 text-sm p-3 rounded-xl mb-4">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 text-sm p-3.5 rounded-xl mb-4 flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="text-xs text-slate-400 block mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  disabled={otpSent}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white disabled:opacity-60 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs text-slate-400 block mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                disabled={mode === "register" && otpSent}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white disabled:opacity-60 focus:outline-none focus:border-emerald-500"
              />
            </div>
            {mode === "register" && otpSent && (
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtpCode("");
                  setSuccessMsg("");
                }}
                className="mt-1 text-xs font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
              >
                Change email address
              </button>
            )}
          </div>

          {mode !== "forgot" && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-slate-400">Password</label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setError("");
                      setSuccessMsg("");
                    }}
                    className="text-xs text-amber-400 hover:text-amber-300 cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={6}
                  disabled={mode === "register" && otpSent}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-10 py-3 text-sm text-white disabled:opacity-60 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3.5 top-3.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPw ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              {mode === "register" && !otpSent && password && (
                <div className="mt-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Password Security</span>
                    <span className={`font-semibold ${strength.text}`}>
                      {strength.label}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${strength.color} transition-all duration-300`}
                      style={{ width: strength.width }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-400 pt-1">
                    <span
                      className={password.length >= 8 ? "text-emerald-400" : ""}
                    >
                      • 8+ characters
                    </span>
                    <span
                      className={
                        /[A-Z]/.test(password) ? "text-emerald-400" : ""
                      }
                    >
                      • 1 Uppercase
                    </span>
                    <span
                      className={
                        /[0-9]/.test(password) ? "text-emerald-400" : ""
                      }
                    >
                      • 1 Number
                    </span>
                    <span
                      className={
                        /[^A-Za-z0-9]/.test(password) ? "text-emerald-400" : ""
                      }
                    >
                      • 1 Symbol (@#$)
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === "register" && otpSent && (
            <div className="rounded-2xl bg-slate-950/90 border border-emerald-400/35 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4" /> Email OTP Code
                </label>

                <button
                  type="button"
                  disabled={resendTimer > 0 || resendingOtp}
                  onClick={() => sendRegistrationOtp(true)}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-bold text-amber-300 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      resendingOtp ? "animate-spin" : ""
                    }`}
                  />
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend OTP"}
                </button>
              </div>

              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                required
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/\s+/g, ""))
                }
                placeholder="Enter OTP from email"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono tracking-widest text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 font-bold text-sm hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === "login"
              ? "Sign In"
              : mode === "register"
              ? otpSent
                ? "Verify OTP & Create Account"
                : "Send Verification OTP"
              : "Send Reset Link"}
          </button>

          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
                setSuccessMsg("");
              }}
              className="w-full py-2.5 text-sm text-slate-400 hover:text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Login
            </button>
          )}
        </form>
      </div>
    </div>
  );
}