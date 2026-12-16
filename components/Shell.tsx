"use client";

import { useState, type ReactNode } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import { Activity, BadgeCheck, Bell, House, Inbox, LogOut, Package, RefreshCw, Search, ShieldCheck } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel";
import { Logo } from "./Logo";
import { Avatar, Sheet } from "./ui";

export type Section = "overview" | "browse" | "listings" | "requests" | "incoming" | "admin" | "automation";
export const SECTIONS: Section[] = ["overview", "browse", "listings", "requests", "incoming", "admin", "automation"];

const MAIN = [
  { id: "overview", label: "Overview", short: "Home", icon: House },
  { id: "browse", label: "Browse tools", short: "Browse", icon: Search },
  { id: "listings", label: "My listings", short: "Listings", icon: Package },
  { id: "requests", label: "My requests", short: "Requests", icon: RefreshCw },
  { id: "incoming", label: "Incoming requests", short: "Inbox", icon: Inbox },
] as const;
const ADMIN = [
  { id: "admin", label: "Admin", icon: ShieldCheck },
  { id: "automation", label: "Automation activity", icon: Activity },
] as const;

export function Shell({
  me, section, go, pending, children,
}: { me: Doc<"users">; section: Section; go: (s: Section) => void; pending: number; children: ReactNode }) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [account, setAccount] = useState(false);
  const isAdmin = me.role === "admin";
  const photo = user?.imageUrl ?? null;
  const leave = () => signOut({ redirectUrl: "/" });

  return (
    <div className="app">
      <aside className="side" aria-label="Main navigation">
        <Logo light />
        <div className="side-profile">
          <Avatar name={me.name} src={photo} size={72} />
          <strong>{me.name}</strong>
          <span className="chips">
            <span className="role-chip">{isAdmin ? "Admin" : "Member"}</span>
            {me.trustedLender && <span className="role-chip gold"><BadgeCheck size={13} /> Trusted lender</span>}
          </span>
        </div>
        <nav className="side-nav">
          {MAIN.map(({ id, label, icon: Icon }) => (
            <button key={id} className="side-link" aria-current={section === id ? "page" : undefined} onClick={() => go(id)}>
              <Icon size={20} strokeWidth={1.9} />
              {label}
              {id === "incoming" && pending > 0 && <span className="count">{pending}</span>}
            </button>
          ))}
          {isAdmin && <span className="side-rule" role="presentation" />}
          {isAdmin && ADMIN.map(({ id, label, icon: Icon }) => (
            <button key={id} className="side-link" aria-current={section === id ? "page" : undefined} onClick={() => go(id)}>
              <Icon size={20} strokeWidth={1.9} />
              {label}
            </button>
          ))}
        </nav>
        <button className="side-link out" onClick={leave}>
          <LogOut size={20} strokeWidth={1.9} /> Sign out
        </button>
      </aside>

      <header className="topbar">
        <span className="topbar-logo"><Logo /></span>
        <span className="topbar-actions">
          <button className="icon-btn round" onClick={() => go("incoming")}
            aria-label={pending ? `Incoming requests, ${pending} waiting` : "Incoming requests"}>
            <Bell size={21} />
            {pending > 0 && <span className="dot">{pending}</span>}
          </button>
          <button className="avatar-btn" onClick={() => setAccount(true)} aria-label="Account">
            <Avatar name={me.name} src={photo} size={36} />
          </button>
        </span>
      </header>

      <main className="main">
        <div className="main-inner">{children}</div>
      </main>

      <nav className="tabbar" aria-label="Main navigation">
        {MAIN.map(({ id, short, icon: Icon }) => (
          <button key={id} className="tab" aria-current={section === id ? "page" : undefined} onClick={() => go(id)}>
            <span className="tab-icon">
              <Icon size={24} strokeWidth={section === id ? 2.3 : 1.8} />
              {id === "incoming" && pending > 0 && <span className="dot">{pending}</span>}
            </span>
            {short}
          </button>
        ))}
      </nav>

      <Sheet open={account} onClose={() => setAccount(false)} title="Account">
        <div className="account">
          <Avatar name={me.name} src={photo} size={72} />
          <strong>{me.name}</strong>
          <span className="chips">
            <span className="role-chip dark">{isAdmin ? "Admin" : "Member"}</span>
            {me.trustedLender && <span className="role-chip gold"><BadgeCheck size={13} /> Trusted lender</span>}
          </span>
        </div>
        {isAdmin && (
          <div className="group">
            {ADMIN.map(({ id, label, icon: Icon }) => (
              <button key={id} className="row linkrow" onClick={() => { setAccount(false); go(id); }}>
                <Icon size={20} /> {label}
              </button>
            ))}
          </div>
        )}
        <button className="btn outline block" onClick={leave}><LogOut size={18} /> Sign out</button>
      </Sheet>
    </div>
  );
}
