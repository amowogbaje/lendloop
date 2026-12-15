"use client";

import { useEffect, useState } from "react";
import { UserButton } from "@clerk/nextjs";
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
    return (
      <main className="wrap">
        <p>You need to sign in to use LendLoop.</p>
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
