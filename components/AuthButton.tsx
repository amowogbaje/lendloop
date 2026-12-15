"use client";

import Link from "next/link";
import { SignInButton, useAuth } from "@clerk/nextjs";

export function AuthButton() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <span className="btn placeholder" aria-hidden="true" />;
  if (isSignedIn) {
    return (
      <Link className="btn primary" href="/app">
        Open LendLoop
      </Link>
    );
  }
  return (
    <SignInButton mode="modal" forceRedirectUrl="/app">
      <button className="btn primary">Sign in to lend or borrow</button>
    </SignInButton>
  );
}
