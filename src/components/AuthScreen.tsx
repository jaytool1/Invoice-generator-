/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { UserProfile, UserRole, SubscriptionPlan } from "../types";
import { 
  auth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail 
} from "../lib/firebase";
import { getUserProfile, createUserProfile } from "../lib/firebaseStore";
import { ShieldCheck, UserCheck, Eye, EyeOff, Loader2, Sparkles, KeyRound, Building, User } from "lucide-react";

interface AuthScreenProps {
  onLoginSuccess: (user: UserProfile) => void;
  isAdminRoute?: boolean;
}

export default function AuthScreen({ onLoginSuccess, isAdminRoute = false }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Auto-fill admin credentials on the admin login screen for easy testing
  useEffect(() => {
    if (isAdminRoute) {
      setEmail("jayydv18@gmail.com");
      setPassword("Jay@12345");
      setIsLogin(true);
      setIsForgotPassword(false);
    } else {
      setEmail("");
      setPassword("");
    }
  }, [isAdminRoute]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      if (isForgotPassword) {
        if (!email) {
          setError("Please enter your email address.");
          setLoading(false);
          return;
        }
        await sendPasswordResetEmail(auth, email);
        setSuccessMessage("A password reset link has been dispatched to your email address!");
        setLoading(false);
        return;
      }

      if (isLogin) {
        // --- LOGIN WORKFLOW ---
        if (isAdminRoute && email !== "jayydv18@gmail.com") {
          setError("Access Denied: Only the designated system administrator can authenticate here.");
          setLoading(false);
          return;
        }

        try {
          // Attempt Firebase Sign In
          const userCredential = await signInWithEmailAndPassword(auth, email, password);
          const firebaseUser = userCredential.user;
          
          // Fetch associated user profile document from Firestore
          let profile = await getUserProfile(firebaseUser.uid);
          
          if (!profile) {
            // Self-healing: If user is authenticated in Auth but has no firestore profile (e.g. admin seeding)
            const role = firebaseUser.email === "jayydv18@gmail.com" ? UserRole.ADMIN : UserRole.USER;
            const plan = role === UserRole.ADMIN ? SubscriptionPlan.PRO : SubscriptionPlan.FREE;
            profile = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || (role === UserRole.ADMIN ? "Jay Yadav (Admin)" : "Valued Member"),
              email: firebaseUser.email || email,
              role,
              plan,
              status: "active",
              createdAt: new Date().toISOString()
            };
            await createUserProfile(profile);
          }

          if (profile.status === "blocked") {
            setError("Your access account has been suspended by the administration team.");
            setLoading(false);
            return;
          }

          if (isAdminRoute && profile.role !== UserRole.ADMIN) {
            setError("Unauthorized access: Your user profile is lacking admin credentials.");
            setLoading(false);
            return;
          }

          onLoginSuccess(profile);
        } catch (signInErr: any) {
          // --- ADMIN AUTO-SEED WORKFLOW ---
          // If the admin user tries to log in and doesn't exist yet, seed them automatically!
          if (email === "jayydv18@gmail.com" && password === "Jay@12345" && signInErr.code === "auth/user-not-found") {
            try {
              const userCredential = await createUserWithEmailAndPassword(auth, email, password);
              const firebaseUser = userCredential.user;
              const adminProfile: UserProfile = {
                id: firebaseUser.uid,
                name: "Jay Yadav",
                email: "jayydv18@gmail.com",
                role: UserRole.ADMIN,
                plan: SubscriptionPlan.PRO,
                status: "active",
                createdAt: new Date().toISOString()
              };
              await createUserProfile(adminProfile);
              onLoginSuccess(adminProfile);
              setLoading(false);
              return;
            } catch (seedErr: any) {
              console.error("Admin seeding error:", seedErr);
            }
          }

          // Handle wrong password/unregistered error
          setError("Authentication failed. Please verify your email and password.");
        }

      } else {
        // --- SIGN UP REGISTRATION ---
        if (email === "jayydv18@gmail.com") {
          setError("This administrator email address is reserved. Please log in instead.");
          setLoading(false);
          return;
        }

        if (!name || !email || !password) {
          setError("All registration fields are required.");
          setLoading(false);
          return;
        }

        if (password.length < 6) {
          setError("Password must contain at least 6 characters.");
          setLoading(false);
          return;
        }

        // Create Firebase Authentication User
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const firebaseUser = userCredential.user;

        // Build User Profile
        const newUserProfile: UserProfile = {
          id: firebaseUser.uid,
          name,
          email,
          role: UserRole.USER, // STRICTLY user role. Admin is never self-registered!
          plan: SubscriptionPlan.PRO, // Register as PRO instantly for testing all features
          status: "active",
          createdAt: new Date().toISOString()
        };

        await createUserProfile(newUserProfile);
        onLoginSuccess(newUserProfile);
      }
    } catch (err: any) {
      console.error("Auth transaction failure:", err);
      setError(err.message || "An authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
      <div className="absolute inset-0 bg-radial-gradient from-slate-900 via-slate-950 to-slate-950 opacity-80 pointer-events-none" />

      {/* Decorative Blur Backgrounds */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center space-y-3">
        <div className={`text-slate-950 w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-2xl mx-auto shadow-xl ${
          isAdminRoute ? "bg-amber-500 shadow-amber-500/20" : "bg-emerald-500 shadow-emerald-500/20"
        }`}>
          {isAdminRoute ? "🛡️" : "⚡"}
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          {isAdminRoute ? "Smart Invoice Admin Portal" : "Smart Invoice Generator"}
        </h1>
        <p className="text-xs text-slate-400 font-medium">
          {isAdminRoute 
            ? "Administrative controls for platform analytics, users, settings & billing templates" 
            : "Professional B2B Billing, GST calculations, custom payment links & report generation"}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="bg-slate-900/80 backdrop-blur-md border border-slate-800/80 p-8 rounded-2xl shadow-2xl space-y-6">
          
          {/* Tabs - Hidden for Forgot Password or Admin Portal logins */}
          {!isForgotPassword && !isAdminRoute && (
            <div className="flex border-b border-slate-800 pb-3">
              <button
                onClick={() => { setIsLogin(true); setError(null); setSuccessMessage(null); }}
                className={`flex-1 text-center text-xs font-bold uppercase tracking-wider transition ${
                  isLogin ? "text-emerald-400 border-b-2 border-emerald-400 pb-3 -mb-3.5" : "text-slate-500"
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => { setIsLogin(false); setError(null); setSuccessMessage(null); }}
                className={`flex-1 text-center text-xs font-bold uppercase tracking-wider transition ${
                  !isLogin ? "text-emerald-400 border-b-2 border-emerald-400 pb-3 -mb-3.5" : "text-slate-500"
                }`}
              >
                Sign Up
              </button>
            </div>
          )}

          {isAdminRoute && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-center text-xs text-amber-400 font-medium">
              🔑 System Administrators only. Verification required.
            </div>
          )}

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs p-3 rounded-lg text-center font-medium">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs p-3 rounded-lg text-center font-medium">
              {successMessage}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
            {isForgotPassword ? (
              // --- FORGOT PASSWORD ---
              <div className="space-y-4">
                <p className="text-slate-400 text-xs leading-relaxed text-center">
                  Enter your registered account email, and we will send you a secure link to reset your access code.
                </p>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-lg px-3.5 py-2.5 focus:outline-emerald-500"
                    placeholder="you@company.com"
                  />
                </div>
              </div>
            ) : (
              // --- STANDARD SIGN-IN / REGISTRATION ---
              <div className="space-y-4">
                {!isLogin && (
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Company / Your Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-lg pl-9 pr-3.5 py-2.5 focus:outline-emerald-500"
                        placeholder="E.g. Wayne Enterprises"
                      />
                      <Building className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Email Address</label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-lg pl-9 pr-3.5 py-2.5 focus:outline-emerald-500"
                      placeholder="you@company.com"
                    />
                    <User className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Access Code (Password)</label>
                    {isLogin && (
                      <button
                        type="button"
                        onClick={() => { setIsForgotPassword(true); setError(null); setSuccessMessage(null); }}
                        className="text-[10px] font-bold text-slate-500 hover:text-emerald-400 transition"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <div className="flex">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-950 border border-y border-l border-slate-800 text-slate-100 rounded-l-lg pl-3.5 pr-3 py-2.5 focus:outline-emerald-500"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="bg-slate-950 border-r border-y border-slate-800 px-3 rounded-r-lg text-slate-500 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full text-slate-950 font-bold py-3 rounded-lg shadow-lg flex items-center justify-center transition cursor-pointer ${
                isAdminRoute 
                  ? "bg-amber-500 hover:bg-amber-600 shadow-amber-500/10" 
                  : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/10"
              }`}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>
                  {isForgotPassword 
                    ? "Dispatch Recovery Email" 
                    : isLogin 
                    ? "Verify & Sign In" 
                    : "Create Free Account"}
                </span>
              )}
            </button>
          </form>

          {/* Forgot Password back toggler */}
          {isForgotPassword && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => { setIsForgotPassword(false); setError(null); setSuccessMessage(null); }}
                className="text-xs font-semibold text-slate-400 hover:text-white transition"
              >
                ← Back to Login
              </button>
            </div>
          )}

          {/* Quick Access Portal Link */}
          <div className="border-t border-slate-800/80 pt-4 flex justify-between items-center text-[10px] text-slate-500 font-bold">
            <span>
              {isAdminRoute ? "Standard User?" : "System Administrator?"}
            </span>
            <button
              onClick={() => {
                if (isAdminRoute) {
                  window.location.hash = "";
                } else {
                  window.location.hash = "#/admin/login";
                }
                setError(null);
                setSuccessMessage(null);
              }}
              className="text-emerald-400 hover:text-emerald-300 flex items-center space-x-1"
            >
              <KeyRound className="h-3 w-3" />
              <span>{isAdminRoute ? "Go to User Portal" : "Go to Admin Portal"}</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
