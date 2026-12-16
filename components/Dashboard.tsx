"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/client";
import { Admin } from "./Admin";
import { Browse } from "./Browse";
import { Incoming } from "./Incoming";
import { LogoMark } from "./Logo";
import { MyListings } from "./MyListings";
import { MyRequests } from "./MyRequests";
import { Overview } from "./Overview";
import { SECTIONS, Shell, type Section } from "./Shell";
import { ToolSheet, type ToolSheetState } from "./ToolSheet";
import { ErrorLine, Toast } from "./ui";

function Gate({ children }: { children: ReactNode }) {
  return (
    <main className="gate">
      <div className="gate-card">
        <LogoMark size={52} />
        {children}
      </div>
    </main>
  );
}

export function Dashboard() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { isSignedIn: clerkSignedIn } = useAuth(); // Clerk's own view of the session
  const store = useMutation(api.users.store);
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const incoming = useQuery(api.requests.incomingRequests, me ? {} : "skip");
  const [section, setSection] = useState<Section>("overview");
  const [toolSheet, setToolSheet] = useState<ToolSheetState>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // First sign-in creates our users row (role "user"). Safe to repeat.
  useEffect(() => {
    if (isAuthenticated) store().catch((e) => setSyncError(errorMessage(e)));
  }, [isAuthenticated, store]);

  // The section lives in the URL hash so reload and back keep your place.
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1) as Section;
      if (SECTIONS.includes(h)) setSection(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);
  const go = useCallback((s: Section) => {
    setSection(s);
    window.history.replaceState(null, "", `#${s}`);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  if (syncError) {
    return <Gate><ErrorLine message={syncError} /></Gate>;
  }
  if (isLoading || (isAuthenticated && me === undefined) || me === null) {
    return <Gate><p className="muted">Setting up your account&hellip;</p></Gate>;
  }
  if (!isAuthenticated || !me) {
    // Clerk knows who you are but Convex did not accept the token: a setup problem, not a sign-in problem.
    if (clerkSignedIn) {
      return (
        <Gate>
          <h1>Signed in, but the backend didn&rsquo;t accept your session</h1>
          <p className="muted">
            Convex is not trusting Clerk yet. Check that the Convex integration is activated in Clerk, that{" "}
            <code>CLERK_JWT_ISSUER_DOMAIN</code> in <code>.env</code> equals your Clerk Frontend API URL, and that
            you ran <code>./scripts/set-convex-env.sh</code> and restarted <code>convex-dev</code>. See
            &ldquo;Troubleshooting sign-in&rdquo; in the README.
          </p>
        </Gate>
      );
    }
    return (
      <Gate>
        <h1>Sign in to use LendLoop</h1>
        <p className="muted">You need an account to list, borrow and manage tools.</p>
        <SignInButton mode="modal" forceRedirectUrl="/app">
          <button className="btn primary">Sign in or sign up</button>
        </SignInButton>
      </Gate>
    );
  }

  const pending = incoming?.filter((r) => r.status === "pending").length ?? 0;
  const isAdmin = me.role === "admin";
  const addTool = () => setToolSheet({ mode: "create" });

  return (
    <Shell me={me} section={section} go={go} pending={pending}>
      {section === "overview" && <Overview me={me} go={go} onAddTool={addTool} />}
      {section === "browse" && <Browse me={me} onToast={setToast} />}
      {section === "listings" && <MyListings onAdd={addTool} onEdit={(tool) => setToolSheet({ mode: "edit", tool })} />}
      {section === "requests" && <MyRequests onBrowse={() => go("browse")} />}
      {section === "incoming" && <Incoming />}
      {isAdmin && (section === "admin" || section === "automation") && <Admin view={section} />}
      <ToolSheet state={toolSheet} onClose={() => setToolSheet(null)} onDone={setToast} />
      <Toast message={toast} />
    </Shell>
  );
}
