'use client';

import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { LogOut, ChefHat, LayoutDashboard, ShieldCheck, BellRing } from 'lucide-react';

export function Navbar({ title }: { title?: string }) {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9A441]/20 bg-[#070605]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-10 w-10 overflow-hidden rounded-xl border border-[#D9A441]/40 bg-black shadow-lg shadow-[#D9A441]/15">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.jpg"
                alt="RestroSutra"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight gold-gradient-text">
                RestroSutra
              </span>
              {title && (
                <span className="ml-2 hidden rounded-full border border-[#D9A441]/35 bg-[#D9A441]/10 px-2.5 py-0.5 text-xs font-medium text-[#F3C669] sm:inline-block">
                  {title}
                </span>
              )}
            </div>
          </Link>
        </div>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/kds"
            className="flex items-center gap-1.5 rounded-lg border border-[#D9A441]/20 bg-[#110E0B] px-3 py-1.5 text-xs font-medium text-[#FAF4E8] hover:border-[#D9A441]/60"
          >
            <ChefHat className="h-3.5 w-3.5 text-[#D9A441]" />
            <span className="hidden sm:inline">Kitchen</span>
          </Link>
          <Link
            href="/waiter"
            className="flex items-center gap-1.5 rounded-lg border border-[#D9A441]/20 bg-[#110E0B] px-3 py-1.5 text-xs font-medium text-[#FAF4E8] hover:border-[#D9A441]/60"
          >
            <BellRing className="h-3.5 w-3.5 text-[#D9A441]" />
            <span className="hidden sm:inline">Waiter</span>
          </Link>
          <Link
            href="/owner"
            className="flex items-center gap-1.5 rounded-lg border border-[#D9A441]/20 bg-[#110E0B] px-3 py-1.5 text-xs font-medium text-[#FAF4E8] hover:border-[#D9A441]/60"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-[#D9A441]" />
            <span className="hidden sm:inline">Owner</span>
          </Link>
          {session?.user?.role === 'SUPER_ADMIN' && (
            <Link
              href="/admin"
              className="flex items-center gap-1.5 rounded-lg border border-[#1E4D3B] bg-[#1E4D3B]/40 px-3 py-1.5 text-xs font-medium text-[#FAF4E8]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}
          {session?.user ? (
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="flex items-center gap-1.5 rounded-lg bg-[#1A1510] px-3 py-1.5 text-xs font-medium text-[#B6A88E] hover:text-[#FAF4E8]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{session.user.name?.split(' ')[0]}</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-gradient-to-r from-[#F3C669] to-[#D9A441] px-3.5 py-1.5 text-xs font-bold text-[#070605] hover:opacity-95"
            >
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
