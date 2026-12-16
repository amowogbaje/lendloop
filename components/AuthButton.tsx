"use client";

import Link from "next/link";
import { SignInButton, useAuth } from "@clerk/nextjs";

type Props = { label?: string; variant?: "primary" | "outline" | "light" };

// Opens Clerk's sign-in modal; for someone already signed in it becomes a link into the app.
export function AuthButton({ label = "Sign in to lend or borrow", variant = "primary" }: Props) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <span className="btn placeholder" aria-hidden="true" />;
  if (isSignedIn) {
    return (
      <Link className={`btn ${variant}`} href="/app">
        Open LendLoop
      </Link>
    );
  }
  return (
    <SignInButton mode="modal" forceRedirectUrl="/app">
      <button className={`btn ${variant}`}>{label}</button>
    </SignInButton>
  );
}
