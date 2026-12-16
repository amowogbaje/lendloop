"use client";

import { useEffect, useState } from "react";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/client";
import { Admin } from "./Admin";
import { Browse } from "./Browse";
import { Incoming } from "./Incoming";
import { Logo } from "./Logo";
import { MyListings } from "./MyListings";
import { MyRequests } from "./MyRequests";
import { ErrorLine } from "./ui";

type Tab = "browse" | "listings" | "requests" | "incoming" | "admin";

export function Dashboard() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { isSignedIn: clerkSignedIn } = useAuth(); // Clerk's own view of the session
  const store = useMutation(api.users.store);
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const incoming = useQuery(api.requests.incomingRequests, me ? {} : "skip");
  const [tab, setTab] = useState<Tab>("browse");
  const [syncError, setSyncError] = useState<string | null>(null);

  // First sign-in creates our users row (role "user"). Safe to repeat.
  useEffect(() => {
    if (isAuthenticated) store().catch((e) => setSyncError(errorMessage(e)));
  }, [isAuthenticated, store]);

  if (syncError) {
    return (
      <main className="wrap">
        <ErrorLine message={syncError} />
      </main>
    );
  }
  if (isLoading || (isAuthenticated && me === undefined) || me === null) {
    return (
      <main className="wrap">
        <p className="muted">Setting up your account&hellip;</p>
      </main>
    );
  }
  if (!isAuthenticated || !me) {
    // Clerk knows who you are but Convex did not accept the token: a setup problem, not a sign-in problem.
    if (clerkSignedIn) {
      return (
        <main className="wrap">
          <h1 className="h-md">Signed in, but the backend didn&rsquo;t accept your session</h1>
          <p>
            Convex is not trusting Clerk yet. Check that the Convex integration is activated in Clerk,
            that <code>CLERK_JWT_ISSUER_DOMAIN</code> in <code>.env</code> equals your Clerk Frontend API
            URL, and that you ran <code>./scripts/set-convex-env.sh</code> and restarted{" "}
            <code>convex-dev</code>. See &ldquo;Troubleshooting sign-in&rdquo; in the README.
          </p>
        </main>
      );
    }
    return (
      <main className="wrap">
        <h1 className="h-md">Sign in to use LendLoop</h1>
        <p className="muted">You need an account to list, borrow and manage tools.</p>
        <SignInButton mode="modal" forceRedirectUrl="/app">
          <button className="btn primary">Sign in or sign up</button>
        </SignInButton>
      </main>
    );
  }

  const pendingCount = incoming?.filter((r) => r.status === "pending").length ?? 0;
  const tabs: { id: Tab; label: string }[] = [
    { id: "browse", label: "Browse tools" },
    { id: "listings", label: "My listings" },
    { id: "requests", label: "My requests" },
    { id: "incoming", label: pendingCount ? `Incoming requests (${pendingCount})` : "Incoming requests" },
    ...(me.role === "admin" ? [{ id: "admin" as const, label: "Admin" }] : []),
  ];

  return (
    <main className="wrap">
      <header className="bar">
        <Logo />
        <div className="who">
          <span className="muted">{me.name}</span>
          <UserButton />
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label="LendLoop sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className="tab"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === "browse" && <Browse me={me} />}
        {tab === "listings" && <MyListings />}
        {tab === "requests" && <MyRequests />}
        {tab === "incoming" && <Incoming />}
        {tab === "admin" && me.role === "admin" && <Admin />}
      </div>
    </main>
  );
}
