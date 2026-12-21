import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { db } from "@/db";
import {
  user,
  session,
  account,
  verification,
  rateLimit,
} from "@/lib/schema/auth-schema";

const isDev = process.env.NODE_ENV === "development";

// Better Auth keys its production defaults (rate limiting on, default-secret
// check) off NODE_ENV === "production", which Vercel's function runtime does
// not reliably set. Treat anything that isn't the local dev server as deployed.
const isDeployed = !isDev;

const secret = process.env.BETTER_AUTH_SECRET;
if (!secret && isDeployed) {
  throw new Error("BETTER_AUTH_SECRET must be set outside local development");
}

// Only this project's hosts: never every *.vercel.app deployment.
const allowedHosts = [
  "tv4me.app",
  "tv4me-rollos-projects-b7537417.vercel.app",
  "tv4me-*-rollos-projects-b7537417.vercel.app",
  ...(isDev ? ["localhost:3000", "localhost:5173"] : []),
];

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user,
      session,
      account,
      verification,
      rateLimit,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  // Change-email stays off until email verification ships (RKD-33); nothing
  // in the UI uses it yet.
  user: {
    changeEmail: {
      enabled: false,
    },
  },
  secret,
  baseURL: {
    allowedHosts,
    protocol: isDev ? "http" : "https",
  },
  trustedOrigins: allowedHosts.map(
    (host) => `${isDev && host.startsWith("localhost") ? "http" : "https"}://${host}`,
  ),
  rateLimit: {
    // Database storage so limits hold across serverless instances. Vercel
    // sets x-forwarded-for to the real client IP, which Better Auth keys on.
    enabled: isDeployed,
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
    },
  },
  plugins: [tanstackStartCookies()],
});
