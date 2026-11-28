import { NextAuthOptions, getServerSession } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { UserRole } from '@prisma/client';
import { NextResponse } from 'next/server';

export const authOptions: NextAuthOptions = {
  secret:
    process.env.NEXTAUTH_SECRET ||
    'restrosutra-dev-secret-change-in-production-2026',
  cookies: {
    sessionToken: {
      name:
        process.env.NEXTAUTH_URL?.startsWith('https://')
          ? '__Secure-next-auth.session-token'
          : 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: Boolean(process.env.NEXTAUTH_URL?.startsWith('https://')),
      },
    },
  },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
  pages: {
    signIn: '/login',
  },
  providers: [
    CredentialsProvider({
      id: 'credentials',
      name: 'Email & Password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        otp: { label: 'OTP Code', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.email) return null;
        const email = credentials.email.toLowerCase().trim();

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.isActive) return null;

        // Mode A: OTP Login
        if (credentials.otp && credentials.otp.trim().length > 0) {
          const otpRecord = await prisma.otpToken.findFirst({
            where: {
              email,
              code: credentials.otp.trim(),
              used: false,
              expiresAt: { gt: new Date() },
            },
            orderBy: { createdAt: 'desc' },
          });
          if (!otpRecord) return null;

          await prisma.otpToken.update({
            where: { id: otpRecord.id },
            data: { used: true },
          });

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            restaurantId: user.restaurantId,
            branchId: user.branchId,
          };
        }

        // Mode B: Password Login
        if (!credentials.password || !user.passwordHash) return null;
        const valid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          restaurantId: user.restaurantId,
          branchId: user.branchId,
        };
      },
    }),
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google' && user.email) {
        const existing = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase() },
        });
        if (!existing) {
          // Auto-provision as OWNER with trial restaurant if signing in via Google
          return false; // Require pre-registered or explicit signup for staff/owner safety
        }
        if (!existing.isActive) return false;
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.restaurantId = user.restaurantId;
        token.branchId = user.branchId;
      } else if (token.email) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { email: token.email },
            select: { id: true, role: true, restaurantId: true, branchId: true, isActive: true },
          });
          if (dbUser && dbUser.isActive) {
            token.id = dbUser.id;
            token.role = dbUser.role;
            token.restaurantId = dbUser.restaurantId;
            token.branchId = dbUser.branchId;
          }
        } catch {
          // Keep existing JWT claims if database is temporarily unreachable
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
        session.user.restaurantId = (token.restaurantId as string | null) ?? null;
        session.user.branchId = (token.branchId as string | null) ?? null;
      }
      return session;
    },
  },
};

export async function getAuthSession() {
  return getServerSession(authOptions);
}

/**
 * RBAC Guard for API routes.
 */
export async function requireRole(allowedRoles: UserRole[]) {
  const session = await getAuthSession();
  if (!session?.user) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
      session: null,
    };
  }
  if (!allowedRoles.includes(session.user.role)) {
    return {
      error: NextResponse.json({ error: 'Forbidden: Insufficient role' }, { status: 403 }),
      session: null,
    };
  }
  return { error: null, session };
}

/**
 * Verifies that the authenticated user can access the requested branchId.
 * - SUPER_ADMIN: all branches
 * - OWNER: any branch belonging to their restaurantId
 * - BRANCH_MANAGER / KITCHEN_STAFF / WAITER: ONLY their assigned branchId
 */
export async function requireBranchAccess(
  branchId: string,
  allowedRoles: UserRole[]
) {
  const { error, session } = await requireRole(allowedRoles);
  if (error || !session) return { error, session: null };

  if (session.user.role === UserRole.SUPER_ADMIN) {
    return { error: null, session };
  }

  if (session.user.role === UserRole.OWNER) {
    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { restaurantId: true },
    });
    if (!branch || branch.restaurantId !== session.user.restaurantId) {
      return {
        error: NextResponse.json({ error: 'Forbidden: Branch outside your restaurant' }, { status: 403 }),
        session: null,
      };
    }
    return { error: null, session };
  }

  if (session.user.branchId !== branchId) {
    return {
      error: NextResponse.json({ error: 'Forbidden: Staff can only access their own branch' }, { status: 403 }),
      session: null,
    };
  }

  return { error: null, session };
}
