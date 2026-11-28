'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { KeyRound, Mail, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [email, setEmail] = useState('owner@spicegarden.com');
  const [password, setPassword] = useState('demo1234');
  const [otp, setOtp] = useState('');
  const [otpSentMsg, setOtpSentMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async () => {
    setError('');
    setOtpSentMsg('');
    const res = await fetch('/api/auth/otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not send OTP');
      return;
    }
    setOtpSentMsg(data.devOtp ? `OTP sent! (Dev OTP: ${data.devOtp})` : 'OTP sent to your email.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await signIn('credentials', {
      redirect: false,
      email,
      password: mode === 'password' ? password : '',
      otp: mode === 'otp' ? otp : '',
    });

    setLoading(false);
    if (res?.error) {
      setError('Invalid credentials or OTP. Please check and try again.');
      return;
    }

    if (email.includes('kitchen')) router.push('/kitchen');
    else if (email.includes('ali') || email.includes('ravi')) router.push('/waiter');
    else if (email.includes('admin@restrosutra')) router.push('/admin');
    else router.push('/dashboard');
  };

  const quickFill = (demoEmail: string, demoPass: string) => {
    setMode('password');
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070605] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#D9A441]/25 bg-[#110E0B] p-8 shadow-2xl shadow-[#D9A441]/10">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 overflow-hidden rounded-xl border border-[#D9A441]/40 bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="RestroSutra" className="h-full w-full object-cover" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold gold-gradient-text">RestroSutra Login</h1>
            <p className="text-xs text-[#B6A88E]">Spice Garden &amp; Multi-Branch OS</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-[#070605] p-1 border border-[#D9A441]/15">
          <button
            type="button"
            onClick={() => setMode('password')}
            className={`rounded-lg py-2 text-xs font-semibold transition ${mode === 'password'
              ? 'bg-gradient-to-r from-[#F3C669] to-[#D9A441] text-[#070605]'
              : 'text-[#B6A88E]'
              }`}
          >
            Password Login
          </button>
          <button
            type="button"
            onClick={() => setMode('otp')}
            className={`rounded-lg py-2 text-xs font-semibold transition ${mode === 'otp'
              ? 'bg-gradient-to-r from-[#F3C669] to-[#D9A441] text-[#070605]'
              : 'text-[#B6A88E]'
              }`}
          >
            Email OTP Login
          </button>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-[#B6A88E]">Email Address</label>
            <div className="mt-1 flex items-center rounded-xl border border-[#D9A441]/20 bg-[#070605] px-3">
              <Mail className="h-4 w-4 text-[#B6A88E]" />
              <input
                type="email"
                required
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent px-3 py-2.5 text-sm text-[#FAF4E8] outline-none"
                placeholder="owner@spicegarden.com"
              />
            </div>
          </div>

          {mode === 'password' ? (
            <div>
              <label className="text-xs font-medium text-[#B6A88E]">Password</label>
              <div className="mt-1 flex items-center rounded-xl border border-[#D9A441]/20 bg-[#070605] px-3">
                <KeyRound className="h-4 w-4 text-[#B6A88E]" />
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-[#FAF4E8] outline-none"
                />
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#B6A88E]">6-Digit OTP</label>
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  className="text-xs font-semibold text-[#F3C669] hover:underline"
                >
                  Send OTP
                </button>
              </div>
              <input
                type="text"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit code"
                className="mt-1 w-full rounded-xl border border-[#D9A441]/20 bg-[#070605] px-3 py-2.5 text-sm text-[#FAF4E8] outline-none"
              />
              {otpSentMsg && <p className="mt-1.5 text-xs text-emerald-400">{otpSentMsg}</p>}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-[#F3C669] to-[#D9A441] py-3 text-sm font-bold text-[#070605] transition hover:opacity-95 disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In to RestroSutra'}
          </button>
        </form>

        {/* Demo Quick Logins */}
        <div className="mt-6 border-t border-[#D9A441]/15 pt-5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F3C669]">
            <Sparkles className="h-3.5 w-3.5" />
            Demo Accounts (Spice Garden)
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => quickFill('owner@spicegarden.com', 'demo1234')}
              className="rounded-lg border border-[#D9A441]/15 bg-[#1A1510] px-2.5 py-2 text-left hover:border-[#D9A441]"
            >
              <div className="font-semibold text-[#FAF4E8]">Owner</div>
              <div className="truncate text-[10px] text-[#B6A88E]">owner@spicegarden.com</div>
            </button>
            <button
              type="button"
              onClick={() => quickFill('kitchen.purani@spicegarden.com', 'demo1234')}
              className="rounded-lg border border-[#D9A441]/15 bg-[#1A1510] px-2.5 py-2 text-left hover:border-[#D9A441]"
            >
              <div className="font-semibold text-[#FAF4E8]">Kitchen KDS</div>
              <div className="truncate text-[10px] text-[#B6A88E]">kitchen.purani@...</div>
            </button>
            <button
              type="button"
              onClick={() => quickFill('ali@spicegarden.com', 'demo1234')}
              className="rounded-lg border border-[#D9A441]/15 bg-[#1A1510] px-2.5 py-2 text-left hover:border-[#D9A441]"
            >
              <div className="font-semibold text-[#FAF4E8]">Waiter Ali</div>
              <div className="truncate text-[10px] text-[#B6A88E]">ali@spicegarden.com</div>
            </button>
            <button
              type="button"
              onClick={() => quickFill('admin@restrosutra.in', 'admin1234')}
              className="rounded-lg border border-[#D9A441]/15 bg-[#1A1510] px-2.5 py-2 text-left hover:border-[#D9A441]"
            >
              <div className="font-semibold text-[#FAF4E8]">Super Admin</div>
              <div className="truncate text-[10px] text-[#B6A88E]">admin@restrosutra.in</div>
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-[#B6A88E]">
          <Link href="/" className="hover:text-[#F3C669]">
            ← Back to Home
          </Link>
        </p>
      </div>
    </div>
  );
}
