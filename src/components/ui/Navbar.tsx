'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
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
  Menu,
  X,
  CalendarClock,
  Sparkles,
  History,
  BarChart2,
} from 'lucide-react';

interface NavLinkItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: string[];
}

const STAFF_NAV_LINKS: NavLinkItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { href: '/kitchen', label: 'Kitchen', icon: ChefHat, roles: ['OWNER', 'BRANCH_MANAGER', 'KITCHEN_STAFF', 'WAITER', 'SUPER_ADMIN'] },
  { href: '/waiter', label: 'Waiter', icon: Users, roles: ['OWNER', 'BRANCH_MANAGER', 'WAITER', 'SUPER_ADMIN'] },
  { href: '/branches', label: 'Branches', icon: Store, roles: ['OWNER', 'SUPER_ADMIN'] },
  { href: '/menu-manager', label: 'Menu & Stock', icon: Utensils, roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { href: '/customers', label: 'Customers', icon: Users, roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { href: '/crm', label: 'CRM Hub', icon: BarChart2, roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
  { href: '/billing', label: 'Billing', icon: Receipt, roles: ['OWNER', 'BRANCH_MANAGER', 'WAITER', 'SUPER_ADMIN'] },
  { href: '/settings', label: 'Settings', icon: Settings, roles: ['OWNER', 'BRANCH_MANAGER', 'SUPER_ADMIN'] },
];

const PUBLIC_NAV_LINKS: Array<{ href: string; label: string; icon: typeof Sparkles }> = [
  { href: '/menu/spice-garden', label: 'Live Demo', icon: Sparkles },
  { href: '/reserve', label: 'Book Table', icon: CalendarClock },
  { href: '/my-orders', label: 'My Orders', icon: History },
];

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  OWNER: 'Owner',
  BRANCH_MANAGER: 'Manager',
  WAITER: 'Waiter',
  KITCHEN_STAFF: 'Kitchen',
};

export function Navbar({ title }: { title?: string }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [unpaidDueCount, setUnpaidDueCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  const role = session?.user?.role;

  useEffect(() => {
    if (role !== 'OWNER' && role !== 'BRANCH_MANAGER' && role !== 'SUPER_ADMIN') return;
    fetch('/api/expenses?unpaid=true')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.unpaidCount === 'number') {
          setUnpaidDueCount(d.unpaidCount);
        }
      })
      .catch(() => {});
  }, [role]);

  const visibleLinks = role
    ? STAFF_NAV_LINKS.filter((item) => item.roles.includes(role))
    : PUBLIC_NAV_LINKS;

  const handleSignOut = async () => {
    setMobileOpen(false);
    await signOut({ redirect: false });
    window.location.href = `${window.location.origin}/login`;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4AF37]/25 bg-[#14110E]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link href="/" className="group flex items-center gap-2.5">
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-[#D4AF37]/50 bg-black shadow-[0_0_16px_rgba(212,175,55,0.35)] transition group-hover:shadow-[0_0_22px_rgba(212,175,55,0.55)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.webp"
                alt="RestoNexa"
                width={36}
                height={36}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex min-w-0 items-center">
              <span className="font-display text-lg font-bold tracking-tight gold-gradient-text">
                RestoNexa
              </span>
              {title && (
                <span className="ml-2 hidden truncate rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#D4AF37] sm:inline-block">
                  {title}
                </span>
              )}
            </div>
          </Link>
        </div>

        {/* Mobile right controls */}
        <div className="flex items-center gap-2 md:hidden">
          {!session?.user ? (
            <Link
              href="/login"
              className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-bold text-[#14110E]"
            >
              Login
            </Link>
          ) : (
            <span className="rounded-full border border-[#D4AF37]/35 bg-[#1E1914] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]">
              {ROLE_LABELS[role || ''] || 'Staff'}
            </span>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#1E1914] text-[#FFF9ED] transition hover:border-[#D4AF37]"
          >
            {mobileOpen ? <X className="h-4 w-4 text-[#D4AF37]" /> : <Menu className="h-4 w-4 text-[#D4AF37]" />}
          </button>
        </div>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1.5 overflow-x-auto md:flex">
          {visibleLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FFF9ED]'
                    : 'border-[#D4AF37]/15 bg-[#1E1914] text-[#D6C7AE] hover:border-[#D4AF37]/50 hover:text-[#FFF9ED]'
                }`}
              >
                <item.icon className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>{item.label}</span>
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

          {role === 'SUPER_ADMIN' && (
            <Link
              href="/admin"
              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                pathname === '/admin'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FFF9ED]'
                  : 'border-[#D4AF37]/15 bg-[#1E1914] text-[#D6C7AE] hover:border-[#D4AF37]/50 hover:text-[#FFF9ED]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Admin</span>
            </Link>
          )}

          {session?.user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D4AF37]/15 bg-[#28211A] px-2.5 py-1.5 text-xs font-medium text-[#D6C7AE] transition hover:border-[#D4AF37]/40 hover:text-[#FFF9ED]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span className="hidden lg:inline">
                {session.user.name?.split(' ')[0]} ({ROLE_LABELS[role || ''] || 'Staff'})
              </span>
            </button>
          ) : (
            <Link
              href="/login"
              className="shrink-0 rounded-lg bg-[#D4AF37] px-3.5 py-1.5 text-xs font-bold text-[#14110E] transition hover:brightness-110"
            >
              Staff Login
            </Link>
          )}
        </nav>
      </div>

      {/* Mobile slide-in app drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs md:hidden"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 right-0 z-50 flex w-72 flex-col border-l border-[#D4AF37]/25 bg-[#14110E] shadow-2xl md:hidden"
            >
              <div className="flex items-center justify-between border-b border-[#D4AF37]/20 px-4 py-3.5">
                <div>
                  <div className="font-display text-base font-bold gold-gradient-text">
                    RestoNexa
                  </div>
                  <div className="text-[11px] text-[#D6C7AE]">
                    {session?.user
                      ? `${session.user.name} • ${ROLE_LABELS[role || ''] || 'Staff'}`
                      : 'Guest & Customer Portal'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close drawer"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D4AF37]/25 bg-[#1E1914] text-[#D4AF37]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="flex-1 space-y-1.5 overflow-y-auto p-4">
                {visibleLinks.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FFF9ED]'
                          : 'border-[#D4AF37]/10 bg-[#1E1914] text-[#D6C7AE] hover:border-[#D4AF37]/40 hover:text-[#FFF9ED]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <item.icon className="h-4 w-4 text-[#D4AF37]" />
                        {item.label}
                      </span>
                      {item.href === '/dashboard' && unpaidDueCount > 0 && (
                        <span className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-bold text-[#14110E]">
                          {unpaidDueCount} due
                        </span>
                      )}
                    </Link>
                  );
                })}

                {role === 'SUPER_ADMIN' && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
                      pathname === '/admin'
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#FFF9ED]'
                        : 'border-[#D4AF37]/10 bg-[#1E1914] text-[#D6C7AE]'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
                    Super Admin
                  </Link>
                )}

                {session?.user && (
                  <div className="pt-3 border-t border-[#D4AF37]/15 mt-3 space-y-1.5">
                    <div className="px-1 text-[10px] font-bold uppercase tracking-widest text-[#D6C7AE]/70">
                      Guest Pages
                    </div>
                    {PUBLIC_NAV_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl border border-[#D4AF37]/10 bg-[#1E1914]/60 px-3.5 py-2 text-xs font-medium text-[#D6C7AE] hover:border-[#D4AF37]/40 hover:text-[#FFF9ED]"
                      >
                        <item.icon className="h-3.5 w-3.5 text-[#D4AF37]" />
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </nav>

              <div className="border-t border-[#D4AF37]/20 p-4">
                {session?.user ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#28211A] px-4 py-2.5 text-xs font-bold text-[#FFF9ED] hover:bg-[#D4AF37]/20"
                  >
                    <LogOut className="h-4 w-4 text-[#D4AF37]" />
                    Sign Out
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex w-full items-center justify-center rounded-xl bg-[#D4AF37] px-4 py-2.5 text-xs font-bold text-[#14110E]"
                  >
                    Staff Login
                  </Link>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
