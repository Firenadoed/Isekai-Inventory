import { useRef, useState } from "react";
import { supabaseConfigured } from "../game/supabaseClient.ts";
import type { Profile } from "../game/auth.ts";
import { signInWithGoogle, signInWithPassword, signOut, signUpWithPassword } from "../game/auth.ts";
import { useDialogFocus } from "../lib/hooks/useDialogFocus.ts";

// Login modal: email/password (+ Google OAuth). Required for Live 1v1 /
// Arena ranked rooms; solo modes stay guest-friendly. Presentational —
// App owns the session state; this owns only the form fields.
export interface AuthPanelProps {
  profile: Profile | null;
  email: string | null;
  reason?: string | null;
  onClose: () => void;
  onSignedIn: () => void;
}

const inputCls = "w-full bg-black/40 border border-plum rounded-lg px-3 py-2 text-sm text-cream placeholder:text-muted focus:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD97D]";

export function AuthPanel({ profile, email, reason, onClose, onSignedIn }: AuthPanelProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [mail, setMail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async (): Promise<void> => {
    setBusy(true);
    setErr(null);
    setInfo(null);
    const res = mode === "signup"
      ? await signUpWithPassword(mail.trim(), pw, name)
      : await signInWithPassword(mail.trim(), pw);
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    if (mode === "signup") {
      setInfo("Account created. If email confirmation is enabled, check your inbox — otherwise you are signed in now.");
    }
    onSignedIn();
  };

  const google = async (): Promise<void> => {
    setBusy(true);
    setErr(null);
    const res = await signInWithGoogle();
    setBusy(false);
    if (res.error) setErr(res.error);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/65" onClick={onClose} aria-hidden="true" />
      <div ref={dialogRef} tabIndex={-1} className="panel relative pointer-events-auto w-full max-w-sm max-h-[90dvh] overflow-y-auto p-4 sm:p-5" role="dialog" aria-modal="true" aria-label="Account login">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="font-black text-xl text-cream">Account</h3>
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg bg-panel-raised border border-plum hover:bg-aurora font-bold text-sm">Close</button>
        </div>

        {reason && !profile && (
          <div className="mb-3 rounded-lg bg-gold/12 border border-gold/55 px-3 py-2 text-xs text-cream font-semibold">
            {reason}
          </div>
        )}

        {!supabaseConfigured ? (
          <p className="text-sm text-lavender">Online accounts are not configured on this server (set <code>VITE_SUPABASE_URL</code> / <code>VITE_SUPABASE_ANON_KEY</code>, see .env.example). Solo modes still work offline.</p>
        ) : profile ? (
          <div className="space-y-3">
            <p className="text-sm text-lavender">
              Signed in as <b className="text-cream">{profile.display_name}</b>
              {email ? <span className="block text-xs mt-0.5">({email})</span> : null}
            </p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-black/30 border border-plum/50 px-2 py-2">
                <div className="text-[11px] uppercase tracking-wider text-muted font-black">Rating</div>
                <div className="font-black text-gold">{profile.rating}</div>
              </div>
              <div className="rounded-lg bg-black/30 border border-plum/50 px-2 py-2">
                <div className="text-[11px] uppercase tracking-wider text-muted font-black">Wins</div>
                <div className="font-black text-[#7EE2A8]">{profile.wins}</div>
              </div>
              <div className="rounded-lg bg-black/30 border border-plum/50 px-2 py-2">
                <div className="text-[11px] uppercase tracking-wider text-muted font-black">Losses</div>
                <div className="font-black text-danger-soft">{profile.losses}</div>
              </div>
            </div>
            <p className="text-xs text-lavender">Live 1v1 and Arena rooms are unlocked, and your ranked results feed the leaderboard.</p>
            <button
              type="button"
              disabled={busy}
              onClick={() => { setBusy(true); void signOut().finally(() => { setBusy(false); onClose(); }); }}
              className="w-full px-4 py-2.5 rounded-xl bg-panel-raised border border-plum hover:bg-aurora font-black disabled:opacity-60"
            >
              Log out
            </button>
          </div>
        ) : (
          <form
            className="space-y-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy && mail.trim() && pw) void submit();
            }}
          >
            <p className="text-xs text-lavender">Login is required for ranked Live 1v1 / Arena rooms and the leaderboard. Solo monster and ghost runs stay open to guests.</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setMode("signin"); setErr(null); }} className={`flex-1 px-3 py-2 rounded-lg font-black text-sm border ${mode === "signin" ? "btn-primary" : "bg-panel-raised border border-plum hover:bg-aurora"}`}>Log in</button>
              <button type="button" onClick={() => { setMode("signup"); setErr(null); }} className={`flex-1 px-3 py-2 rounded-lg font-black text-sm border ${mode === "signup" ? "btn-primary" : "bg-panel-raised border border-plum hover:bg-aurora"}`}>Sign up</button>
            </div>
            {mode === "signup" && (
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Display name" aria-label="Display name" className={inputCls} maxLength={24} autoComplete="nickname" />
            )}
            <input value={mail} onChange={(e) => setMail(e.target.value)} placeholder="Email" aria-label="Email" type="email" required aria-invalid={Boolean(err)} className={inputCls} autoComplete="email" />
            <input
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              type="password"
              required
              aria-invalid={Boolean(err)}
              className={inputCls}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
            />
            {err && <p role="alert" className="text-sm text-danger-soft">{err}</p>}
            {info && <p role="status" className="text-sm text-[#7EE2A8]">{info}</p>}
            <button type="submit" disabled={busy || !mail.trim() || !pw} className="w-full px-4 py-2.5 rounded-xl btn-primary font-black disabled:opacity-60">
              {busy ? "Working…" : mode === "signup" ? "Create account" : "Log in"}
            </button>
            <button type="button" disabled={busy} onClick={() => void google()} className="w-full px-4 py-2.5 rounded-xl bg-white text-ink font-black disabled:opacity-60 hover:bg-[#FFE9B8]">
              Continue with Google
            </button>
            <p className="text-[11px] text-muted">Google sign-in needs the Google provider enabled in Supabase Auth settings and this site's URL in the redirect allowlist.</p>
          </form>
        )}
      </div>
    </div>
  );
}
