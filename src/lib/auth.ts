import { AuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { db } from './db';
import * as bcrypt from 'bcryptjs';

export const authOptions: AuthOptions = {
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('กรุณากรอกอีเมลและรหัสผ่าน');
        }

        const user = await db.user.findUnique({
          where: { email: credentials.email.trim().toLowerCase() },
          include: { serviceCenter: true },
        });

        if (!user) {
          throw new Error('ไม่พบผู้ใช้งานนี้ในระบบ หรืออีเมลไม่ถูกต้อง');
        }

        if (!user.active) {
          throw new Error('บัญชีผู้ใช้งานนี้ถูกระงับการใช้งาน');
        }

        const isValid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!isValid) {
          throw new Error('รหัสผ่านไม่ถูกต้อง');
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          serviceCenterId: user.serviceCenterId,
          serviceCenterName: user.serviceCenter?.name || null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        token.serviceCenterId = (user as any).serviceCenterId;
        token.serviceCenterName = (user as any).serviceCenterName;
      }
      
      // Handle session updates (if any dynamic profile edits occur)
      if (trigger === 'update' && session) {
        return { ...token, ...session };
      }

      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.serviceCenterId = token.serviceCenterId as string | null;
        session.user.serviceCenterName = token.serviceCenterName as string | null;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};
