'use client';

import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { UtensilsCrossed, LogOut, ChefHat, LayoutDashboard, ShieldCheck, BellRing } from 'lucide-react';

export function Navbar({ title }: { title?: string }) {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-40 border-b border-[#FBF5EC]/10 bg-[#120E0C]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E87A24] text-[#120E0C] shadow-lg shadow-[#E87A24]/20">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-[#FBF5EC]">
                RestroSutra
              </span>
              {title && (
                <span className="ml-2 hidden rounded-full border border-[#E87A24]/30 bg-[#E87A24]/10 px-2.5 py-0.5 text-xs font-medium text-[#E87A24] sm:inline-block">
                  {title}
                </span>
              )}
            </div>
          </Link>
        </div>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/kds"
            className="flex items-center gap-1.5 rounded-lg border border-[#FBF5EC]/10 bg-[#1C1512] px-3 py-1.5 text-xs font-medium text-[#FBF5EC] hover:border-[#E87A24]/50"
          >
            <ChefHat className="h-3.5 w-3.5 text-[#E87A24]" />
            <span className="hidden sm:inline">Kitchen</span>
          </Link>
          <Link
            href="/waiter"
            className="flex items-center gap-1.5 rounded-lg border border-[#FBF5EC]/10 bg-[#1C1512] px-3 py-1.5 text-xs font-medium text-[#FBF5EC] hover:border-[#E87A24]/50"
          >
            <BellRing className="h-3.5 w-3.5 text-[#E87A24]" />
            <span className="hidden sm:inline">Waiter</span>
          </Link>
          <Link
            href="/owner"
            className="flex items-center gap-1.5 rounded-lg border border-[#FBF5EC]/10 bg-[#1C1512] px-3 py-1.5 text-xs font-medium text-[#FBF5EC] hover:border-[#E87A24]/50"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-[#E87A24]" />
            <span className="hidden sm:inline">Owner</span>
          </Link>
          {session?.user?.role === 'SUPER_ADMIN' && (
            <Link
              href="/admin"
              className="flex items-center gap-1.5 rounded-lg border border-[#1E4D3B] bg-[#1E4D3B]/40 px-3 py-1.5 text-xs font-medium text-[#FBF5EC]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}
          {session?.user ? (
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="flex items-center gap-1.5 rounded-lg bg-[#271E19] px-3 py-1.5 text-xs font-medium text-[#B8A99A] hover:text-[#FBF5EC]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{session.user.name?.split(' ')[0]}</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-[#E87A24] px-3.5 py-1.5 text-xs font-semibold text-[#120E0C] hover:bg-[#F28C38]"
            >
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
