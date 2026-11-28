'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import {
  LogOut,
  ChefHat,
  LayoutDashboard,
  ShieldCheck,
  Store,
  Utensils,
  Users,
  Receipt,
  Settings,
} from 'lucide-react';

const NAV_LINKS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/kitchen', label: 'Kitchen', icon: ChefHat },
  { href: '/branches', label: 'Branches', icon: Store },
  { href: '/menu-manager', label: 'Menu & Stock', icon: Utensils },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/billing', label: 'Billing', icon: Receipt },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function Navbar({ title }: { title?: string }) {
  const { data: session } = useSession();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4AF37]/20 bg-[#0A0A0A]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 overflow-hidden rounded-lg border border-[#D4AF37]/50 bg-black shadow-[0_0_16px_rgba(212,175,55,0.35)] transition group-hover:shadow-[0_0_22px_rgba(212,175,55,0.55)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpg" alt="RestroSutra" className="h-full w-full object-cover" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight gold-gradient-text">
                RestroSutra
              </span>
              {title && (
                <span className="ml-2 hidden rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#D4AF37] xl:inline-block">
                  {title}
                </span>
              )}
            </div>
          </Link>
        </div>

        <nav className="flex items-center gap-1.5 overflow-x-auto">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FFF8E7]'
                    : 'border-[#D4AF37]/15 bg-[#12110E] text-[#B8AD96] hover:border-[#D4AF37]/50 hover:text-[#FFF8E7]'
                }`}
              >
                <item.icon className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span className="hidden md:inline">{item.label}</span>
              </Link>
            );
          })}

          {session?.user?.role === 'SUPER_ADMIN' && (
            <Link
              href="/admin"
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#0B3D2E] bg-[#0B3D2E]/60 px-2.5 py-1.5 text-xs font-medium text-[#FFF8E7]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden lg:inline">Admin</span>
            </Link>
          )}

          {session?.user ? (
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1A1712] px-2.5 py-1.5 text-xs font-medium text-[#B8AD96] hover:text-[#FFF8E7]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">{session.user.name?.split(' ')[0]}</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="shrink-0 rounded-lg bg-[#E87A24] px-3.5 py-1.5 text-xs font-bold text-[#0A0A0A] hover:opacity-95"
            >
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
