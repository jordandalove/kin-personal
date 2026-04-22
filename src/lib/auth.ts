import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(10),
});

const otpTokenSchema = z.object({
  sessionToken: z.string().min(16),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      id: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;

        // If the user has 2FA enabled, refuse to issue a session from this
        // provider. The login server action handles the challenge flow and
        // signs in via the `otp-token` provider after verification.
        if (user.otpEnabled) return null;

        return { id: user.id, email: user.email, name: user.name ?? undefined };
      },
    }),
    Credentials({
      id: "otp-token",
      credentials: {
        sessionToken: { label: "Session token", type: "text" },
      },
      async authorize(raw) {
        const parsed = otpTokenSchema.safeParse(raw);
        if (!parsed.success) return null;

        const otp = await prisma.otpCode.findUnique({
          where: { sessionToken: parsed.data.sessionToken },
          include: { user: true },
        });
        if (!otp || !otp.usedAt) return null;
        // Only honor the token for 60 seconds after verification, so the
        // short-lived sign-in handshake can complete but stolen tokens
        // from DB backups can't be reused.
        const ageMs = Date.now() - otp.usedAt.getTime();
        if (ageMs > 60_000) return null;

        return {
          id: otp.user.id,
          email: otp.user.email,
          name: otp.user.name ?? undefined,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) session.user.id = token.id as string;
      return session;
    },
  },
});
