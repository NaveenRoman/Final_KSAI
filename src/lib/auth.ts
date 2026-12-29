import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "@/lib/db";
import { isDemoAccountDisabled } from "@/lib/demo-accounts";
import bcrypt from "bcryptjs";

export const auth = betterAuth({
  database: prismaAdapter(db, {
    provider: (
      process.env.VERCEL === "1" ||
      Boolean(process.env.VERCEL_ENV) ||
      Boolean(process.env.DATABASE_URL?.startsWith("postgres"))
    )
      ? "postgresql"
      : "sqlite",
  }),
  emailAndPassword: {
    enabled: true,
    password: {
      hash: async (password: string) => {
        return await bcrypt.hash(password, 10);
      },
      verify: async ({ hash, password }) => {
        return await bcrypt.compare(password, hash);
      },
    },
  },
  user: {
    additionalFields: {
      phone: { type: "string", required: false },
      college: { type: "string", required: false },
      department: { type: "string", required: false },
      currentYear: { type: "string", required: false },
      role: { type: "string", required: false, defaultValue: "Student", input: false },
      country: { type: "string", required: false, defaultValue: "United States" },
      provider: { type: "string", required: false, defaultValue: "CREDENTIALS", input: false },
      googleId: { type: "string", required: false, input: false },
      passwordHash: { type: "string", required: false, input: false },
    },
  },
  session: {
    expiresIn: 7 * 24 * 60 * 60, // 7 days
    cookieCache: {
      enabled: false,
    },
  },
  account: {
    storeStateStrategy: "database",
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          // Security safeguard: Prevent session creation via any Better Auth endpoint for disabled demo accounts
          const dbUser = await db.user.findUnique({
            where: { id: session.userId },
            select: { provider: true },
          });
          if (isDemoAccountDisabled(dbUser)) {
            throw new APIError("FORBIDDEN", {
              message: "This demo account is currently disabled. Contact the test operator.",
            });
          }
          return { data: session };
        },
      },
    },
    user: {
      update: {
        before: async (user) => {
          // Security safeguard: Never downgrade or alter user roles via Better Auth update-user
          if ("role" in user) {
            delete user.role;
          }
          // Security safeguard: Never alter account/demo ownership provider marker via Better Auth update-user
          if ("provider" in user) {
            delete user.provider;
          }
          // Security safeguard: Never overwrite or clear existing passwords during OAuth linking/sync
          if ("passwordHash" in user) {
            delete user.passwordHash;
          }
          return { data: user };
        },
      },
    },
  },
  baseURL:
    process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.NODE_ENV === "production" || process.env.VERCEL === "1"
      ? "https://www.knowledgestreamai.com"
      : process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  trustedOrigins: [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://knowledgestreamai.com",
    "https://www.knowledgestreamai.com",
    "https://final-ksai.vercel.app",
    ...(process.env.NEXT_PUBLIC_APP_URL ? [process.env.NEXT_PUBLIC_APP_URL] : []),
    ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
    ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
  ],
});
