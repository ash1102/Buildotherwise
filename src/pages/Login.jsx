import React, { useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogIn, Mail, Lock, Loader2 } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import { safeReturnTo } from "@/lib/authReturnTo";
import { destinationAfterAuth } from "@/lib/destinationAfterAuth";

const REMEMBER_EMAIL_KEY = "entrepalooza.rememberedLoginEmail";
function rememberedEmail() {
  try { return localStorage.getItem(REMEMBER_EMAIL_KEY) || ""; } catch { return ""; }
}

export default function Login() {
  const [email, setEmail] = useState(rememberedEmail);
  const [rememberEmail, setRememberEmail] = useState(() => Boolean(rememberedEmail()));
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Post-login destination (e.g. the MCP OAuth consent page sends users here
  // with returnTo so the grant flow can resume). Same-origin paths only.
  const returnTo = safeReturnTo();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await base44.auth.loginViaEmailPassword(email, password);
      try {
        if (rememberEmail) localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
        else localStorage.removeItem(REMEMBER_EMAIL_KEY);
      } catch { /* Browser storage may be unavailable. */ }
      window.location.href = await destinationAfterAuth(result?.user, returnTo);
    } catch (err) {
      setError(err.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      icon={LogIn}
      title="Welcome to Entrepalooza"
      subtitle="Log in to continue, or create an account to begin. Your place and notes are saved when you return."
      footer={
        <>
          Don't have an account?{" "}
          <Link
            to={"/register" + (returnTo !== "/" ? "?returnTo=" + encodeURIComponent(returnTo) : "")}
            className="text-primary font-medium hover:underline"
          >
            Create one
          </Link>
          <span className="mt-3 block text-[13px] leading-relaxed text-muted-foreground">
            Your account opens the lessons, journal, Life Map and community tools and saves your progress. Other participants cannot see your saved writing unless you choose to share it.
          </span>
          <span className="mt-3 block text-[13px] leading-relaxed text-muted-foreground">Want to look around first? <Link to="/programs" className="font-medium text-primary underline underline-offset-2">See how the program works</Link>.</span>
        </>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="email"
              name="username"
              type="email"
              autoComplete="username"
              autoFocus
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10 h-12"
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="inline-flex min-h-[24px] items-center py-1 text-xs text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-10 h-12"
              required
            />
          </div>
        </div>
        <label className="flex min-h-[44px] items-center gap-3 text-[14px] text-foreground">
          <input type="checkbox" checked={rememberEmail} onChange={e => { setRememberEmail(e.target.checked); if (!e.target.checked) { try { localStorage.removeItem(REMEMBER_EMAIL_KEY); } catch { /* optional browser storage */ } } }} className="h-4 w-4 accent-primary" />
          Remember my email on this device
        </label>
        <p className="text-xs text-muted-foreground">You stay signed in on this browser until your session ends or you log out. Your browser’s password manager can save your password.</p>
        <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Logging in...
            </>
          ) : (
            "Log in"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
