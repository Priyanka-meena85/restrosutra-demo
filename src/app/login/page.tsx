'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { KeyRound, Mail, Sparkles, User, Store, MapPin, Phone, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';

type AuthMode = 'password' | 'otp' | 'signup';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('password');
  const [email, setEmail] = useState('owner@spicegarden.com');
  const [password, setPassword] = useState('demo1234');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpSentMsg, setOtpSentMsg] = useState('');

  // Signup fields
  const [fullName, setFullName] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [branchName, setBranchName] = useState('Main Branch');
  const [city, setCity] = useState('Bengaluru');
  const [phone, setPhone] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const routeByEmailOrRole = (targetEmail: string) => {
    const lower = targetEmail.toLowerCase();
    if (lower.includes('kitchen')) router.push('/kitchen');
    else if (lower.includes('ali') || lower.includes('ravi')) router.push('/waiter');
    else if (lower.includes('admin@restrosutra')) router.push('/admin');
    else router.push('/dashboard');
  };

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

    if (mode === 'signup') {
      try {
        const regRes = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: fullName,
            email,
            password,
            restaurantName,
            branchName,
            city,
            phone: phone || undefined,
          }),
        });
        const regData = await regRes.json();
        if (!regRes.ok) {
          setLoading(false);
          setError(
            typeof regData.error === 'string'
              ? regData.error
              : 'Please fill all required fields (Password min 8 chars).'
          );
          return;
        }

        const loginRes = await signIn('credentials', {
          redirect: false,
          email: email.trim().toLowerCase(),
          password,
        });
        setLoading(false);
        if (loginRes?.error) {
          setMode('password');
          setError('Account created! Please sign in.');
          return;
        }
        router.push('/dashboard');
        return;
      } catch {
        setLoading(false);
        setError('Signup failed. Please try again.');
        return;
      }
    }

    const res = await signIn('credentials', {
      redirect: false,
      email: email.trim().toLowerCase(),
      password: mode === 'password' ? password : '',
      otp: mode === 'otp' ? otp.trim() : '',
    });

    setLoading(false);
    if (res?.error) {
      setError('Invalid credentials or OTP. Please check and try again.');
      return;
    }

    routeByEmailOrRole(email);
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setMode('password');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
    setLoading(true);
    const res = await signIn('credentials', {
      redirect: false,
      email: demoEmail,
      password: demoPass,
    });
    setLoading(false);
    if (res?.error) {
      setError('Demo login failed. Make sure database is seeded.');
      return;
    }
    routeByEmailOrRole(demoEmail);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#14110E] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#D4AF37]/30 bg-[#1E1914] p-8 shadow-2xl shadow-[#D4AF37]/10">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 overflow-hidden rounded-xl border border-[#D4AF37]/45 bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.webp" alt="Restro Sutra" width={48} height={48} className="h-full w-full object-cover" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold gold-gradient-text">Restro Sutra</h1>
            <p className="text-xs text-[#D6C7AE]">Ek Sutra, Pura Restaurant.</p>
          </div>
        </div>

        {/* 3 Mode Tabs: Password | OTP | Sign Up */}
        <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-xl border border-[#D4AF37]/20 bg-[#14110E] p-1">
          {[
            { id: 'password', label: 'Login' },
            { id: 'otp', label: 'OTP Login' },
            { id: 'signup', label: 'Sign Up' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id as AuthMode);
                setError('');
                if (t.id === 'signup') {
                  setEmail('');
                  setPassword('');
                }
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === t.id
                  ? 'bg-gradient-to-r from-[#FFE29A] to-[#D4AF37] text-[#14110E]'
                  : 'text-[#D6C7AE] hover:text-[#FFF9ED]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} autoComplete="off" className="mt-5 space-y-3.5">
          {mode === 'signup' && (
            <>
              <div>
                <label className="text-xs font-medium text-[#D6C7AE]">Your Full Name</label>
                <div className="mt-1 flex items-center rounded-xl border border-[#D4AF37]/20 bg-[#14110E] px-3">
                  <User className="h-4 w-4 text-[#D6C7AE]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-transparent px-3 py-2.5 text-sm text-[#FFF9ED] outline-none"
                    placeholder="e.g. Aarav Sharma"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-medium text-[#D6C7AE]">Restaurant Name</label>
                  <div className="mt-1 flex items-center rounded-xl border border-[#D4AF37]/20 bg-[#14110E] px-2.5">
                    <Store className="h-4 w-4 shrink-0 text-[#D6C7AE]" />
                    <input
                      type="text"
                      required
                      value={restaurantName}
                      onChange={(e) => setRestaurantName(e.target.value)}
                      className="w-full bg-transparent px-2 py-2.5 text-xs text-[#FFF9ED] outline-none"
                      placeholder="Royal Tadka"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#D6C7AE]">Branch Name</label>
                  <input
                    type="text"
                    required
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D4AF37]/20 bg-[#14110E] px-3 py-2.5 text-xs text-[#FFF9ED] outline-none"
                    placeholder="Main Branch"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-medium text-[#D6C7AE]">City</label>
                  <div className="mt-1 flex items-center rounded-xl border border-[#D4AF37]/20 bg-[#14110E] px-2.5">
                    <MapPin className="h-4 w-4 shrink-0 text-[#D6C7AE]" />
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full bg-transparent px-2 py-2.5 text-xs text-[#FFF9ED] outline-none"
                      placeholder="Bengaluru"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#D6C7AE]">Phone (Optional)</label>
                  <div className="mt-1 flex items-center rounded-xl border border-[#D4AF37]/20 bg-[#14110E] px-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-[#D6C7AE]" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-transparent px-2 py-2.5 text-xs text-[#FFF9ED] outline-none"
                      placeholder="+919876543210"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-medium text-[#D6C7AE]">Email Address</label>
            <div className="mt-1 flex items-center rounded-xl border border-[#D4AF37]/20 bg-[#14110E] px-3">
              <Mail className="h-4 w-4 text-[#D6C7AE]" />
              <input
                type="email"
                required
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent px-3 py-2.5 text-sm text-[#FFF9ED] outline-none"
                placeholder="owner@spicegarden.com"
              />
            </div>
          </div>

          {mode === 'password' || mode === 'signup' ? (
            <div>
              <label className="text-xs font-medium text-[#D6C7AE]">
                Password {mode === 'signup' && '(min 8 characters)'}
              </label>
              <div className="mt-1 flex items-center rounded-xl border border-[#D4AF37]/20 bg-[#14110E] px-3">
                <KeyRound className="h-4 w-4 text-[#D6C7AE]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'signup' ? 8 : undefined}
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-[#FFF9ED] outline-none"
                  placeholder={mode === 'signup' ? 'Create a strong password' : '••••••••'}
                  placeholder="owner@spicegarden.com"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#D6C7AE] hover:text-[#FFF9ED]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#D6C7AE]">6-Digit OTP</label>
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
                className="mt-1 w-full rounded-xl border border-[#D4AF37]/20 bg-[#14110E] px-3 py-2.5 text-sm text-[#FFF9ED] outline-none"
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
            className="w-full rounded-xl bg-gradient-to-r from-[#FFE29A] to-[#D4AF37] py-3 text-sm font-bold text-[#14110E] transition hover:opacity-95 disabled:opacity-50"
          >
            {loading
              ? mode === 'signup'
                ? 'Creating Restaurant...'
                : 'Signing in...'
              : mode === 'signup'
              ? 'Create Restaurant Account (Free Trial)'
              : 'Sign In to Restro Sutra'}
          </button>
        </form>

        {/* 1-Click Demo Quick Logins */}
        <div className="mt-6 border-t border-[#D4AF37]/15 pt-5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F3C669]">
            <Sparkles className="h-3.5 w-3.5" />
            1-Click Demo Sign In (Spice Garden)
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => quickLogin('owner@spicegarden.com', 'demo1234')}
              className="rounded-lg border border-[#D4AF37]/20 bg-[#28211A] px-2.5 py-2 text-left hover:border-[#D4AF37]"
            >
              <div className="font-semibold text-[#FFF9ED]">Owner</div>
              <div className="truncate text-[10px] text-[#D6C7AE]">owner@spicegarden.com</div>
            </button>
            <button
              type="button"
              onClick={() => quickLogin('kitchen.purani@spicegarden.com', 'demo1234')}
              className="rounded-lg border border-[#D4AF37]/20 bg-[#28211A] px-2.5 py-2 text-left hover:border-[#D4AF37]"
            >
              <div className="font-semibold text-[#FFF9ED]">Kitchen KDS</div>
              <div className="truncate text-[10px] text-[#D6C7AE]">kitchen.purani@...</div>
            </button>
            <button
              type="button"
              onClick={() => quickLogin('ali@spicegarden.com', 'demo1234')}
              className="rounded-lg border border-[#D4AF37]/20 bg-[#28211A] px-2.5 py-2 text-left hover:border-[#D4AF37]"
            >
              <div className="font-semibold text-[#FFF9ED]">Waiter Ali</div>
              <div className="truncate text-[10px] text-[#D6C7AE]">ali@spicegarden.com</div>
            </button>
            <button
              type="button"
              onClick={() => quickLogin('admin@restrosutra.in', 'admin1234')}
              className="rounded-lg border border-[#D4AF37]/20 bg-[#28211A] px-2.5 py-2 text-left hover:border-[#D4AF37]"
            >
              <div className="font-semibold text-[#FFF9ED]">Super Admin</div>
              <div className="truncate text-[10px] text-[#D6C7AE]">admin@restrosutra.in</div>
            </button>
          </div>

        <p className="mt-5 text-center text-xs text-[#D6C7AE]">
          <Link href="/" className="hover:text-[#F3C669]">
            ← Back to Home
          </Link>
        </p>
      </div>
    </div>
  );
}
