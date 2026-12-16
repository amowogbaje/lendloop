import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// "/" is public. Everything under /app requires a Clerk session.
// (The real enforcement is still in the Convex functions; this just saves a round trip.)
const isProtected = createRouteMatcher(["/app(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    // Clerk-specific frontend API routes
    "/__clerk/(.*)",
  ],
};
