'use client';

import { useEffect, useState } from 'react';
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
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { href: '/kitchen', label: 'Kitchen', icon: ChefHat, roles: ['OWNER', 'BRANCH_MANAGER', 'KITCHEN_STAFF', 'WAITER', 'SUPER_ADMIN'] },
  { href: '/waiter', label: 'Waiter', icon: Users, roles: ['OWNER', 'BRANCH_MANAGER', 'WAITER', 'SUPER_ADMIN'] },
  { href: '/branches', label: 'Branches', icon: Store, roles: ['OWNER', 'SUPER_ADMIN'] },
  { href: '/menu-manager', label: 'Menu & Stock', icon: Utensils, roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { href: '/customers', label: 'Customers', icon: Users, roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { href: '/billing', label: 'Billing', icon: Receipt, roles: ['OWNER', 'BRANCH_MANAGER', 'WAITER', 'SUPER_ADMIN'] },
  { href: '/settings', label: 'Settings', icon: Settings, roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
];

export function Navbar({ title }: { title?: string }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [unpaidDueCount, setUnpaidDueCount] = useState(0);

  useEffect(() => {
    const role = session?.user?.role;
    if (role !== 'OWNER' && role !== 'BRANCH_MANAGER' && role !== 'SUPER_ADMIN') return;
    fetch('/api/expenses?unpaid=true')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.unpaidCount === 'number') {
          setUnpaidDueCount(d.unpaidCount);
        }
      })
      .catch(() => {});
  }, [session?.user?.role]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4AF37]/25 bg-[#14110E]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 overflow-hidden rounded-lg border border-[#D4AF37]/50 bg-black shadow-[0_0_16px_rgba(212,175,55,0.35)] transition group-hover:shadow-[0_0_22px_rgba(212,175,55,0.55)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.webp" alt="RestoNexa" width={36} height={36} className="h-full w-full object-cover" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight gold-gradient-text">
                RestoNexa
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
          {NAV_LINKS.filter((item) => {
            const role = session?.user?.role;
            return !role || item.roles.includes(role);
          }).map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${active
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FFF9ED]'
                  : 'border-[#D4AF37]/15 bg-[#1E1914] text-[#D6C7AE] hover:border-[#D4AF37]/50 hover:text-[#FFF9ED]'
                  }`}
              >
                <item.icon className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span className="hidden md:inline">{item.label}</span>
                {item.href === '/dashboard' && unpaidDueCount > 0 && (
                  <span
                    title={`${unpaidDueCount} unpaid vendor dues`}
                    className="ml-0.5 rounded-full bg-[#D4AF37] px-1.5 py-0.2 text-[10px] font-bold text-[#14110E]"
                  >
                    {unpaidDueCount}
                  </span>
                )}
              </Link>
            );
          })}

          {session?.user?.role === 'SUPER_ADMIN' && (
            <Link
              href="/admin"
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#1E1914] bg-[#1E1914]/60 px-2.5 py-1.5 text-xs font-medium text-[#FFF9ED]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span className="hidden lg:inline">Admin</span>
            </Link>
          )}

          {session?.user ? (
            <button
              onClick={async () => {
                await signOut({ redirect: false });
                window.location.href = `${window.location.origin}/login`;
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#28211A] px-2.5 py-1.5 text-xs font-medium text-[#D6C7AE] hover:text-[#FFF9ED]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">{session.user.name?.split(' ')[0]}</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="shrink-0 rounded-lg bg-[#D4AF37] px-3.5 py-1.5 text-xs font-bold text-[#14110E] hover:opacity-95"
            >
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
