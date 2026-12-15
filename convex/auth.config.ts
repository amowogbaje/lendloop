// Tells Convex to trust JWTs issued by your Clerk instance.
// In Clerk: create a JWT template named "convex", and set
// CLERK_JWT_ISSUER_DOMAIN in the Convex dashboard env vars.
export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: "convex",
    },
  ],
};
