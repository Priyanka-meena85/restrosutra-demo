'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';

export function useAuthGuard(allowedRoles?: string[]) {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'unauthenticated') {
      window.location.href = `${window.location.origin}/login`;
      return;
    }
    if (status === 'authenticated' && allowedRoles && session?.user?.role) {
      if (!allowedRoles.includes(session.user.role)) {
        const role = session.user.role;
        const fallback =
          role === 'KITCHEN_STAFF'
            ? '/kitchen'
            : role === 'WAITER'
            ? '/waiter'
            : role === 'SUPER_ADMIN'
            ? '/admin'
            : '/dashboard';
        window.location.href = `${window.location.origin}${fallback}`;
      }
    }
  }, [status, session, allowedRoles]);

  return { session, status };
}
