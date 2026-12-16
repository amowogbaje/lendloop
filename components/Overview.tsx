"use client";

import type { ReactNode } from "react";
import { useQuery } from "convex/react";
import {
  ArrowRight, BadgeCheck, Bell, Check, Inbox, Package, Plus, RefreshCw, Search, ShieldCheck, Undo2, X, Send,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { buildActivity, type ActivityKind } from "@/lib/activity";
import { CategoryTile } from "@/lib/categories";
import { relativeTime } from "@/lib/client";
import { Skyline } from "./Art";
import type { Section } from "./Shell";

const ACTIVITY_ICON: Record<ActivityKind, ReactNode> = {
  requested: <Send size={17} />,
  approved: <Check size={17} strokeWidth={2.6} />,
  declined: <X size={17} strokeWidth={2.6} />,
  cancelled: <X size={17} strokeWidth={2.6} />,
  returned: <Undo2 size={17} />,
  reminder: <Bell size={17} />,
};

export function Overview({ me, go, onAddTool }: { me: Doc<"users">; go: (s: Section) => void; onAddTool: () => void }) {
  const listings = useQuery(api.tools.myListings);
  const mine = useQuery(api.requests.myRequests);
  const incoming = useQuery(api.requests.incomingRequests);

  const open = mine?.filter((r) => r.status === "pending" || r.loan?.status === "active").length;
  const waiting = incoming?.filter((r) => r.status === "pending").length;
  const activity = mine && incoming ? buildActivity(mine, incoming) : null;
  const first = me.name.split(" ")[0];

  const stats = [
    { id: "listings", label: "My listings", value: listings?.length, icon: Package, to: "listings" },
    { id: "requests", label: "My requests", value: open, icon: RefreshCw, to: "requests" },
    { id: "incoming", label: "Incoming requests", value: waiting, icon: Inbox, to: "incoming" },
  ] as const;

  return (
    <div className="stack">
      <section className="welcome">
        <div>
          <h1>Welcome back, {first} <span aria-hidden="true">&#128075;</span></h1>
          <p>Let&rsquo;s keep our neighbourhood resourceful together.</p>
        </div>
        <Skyline />
      </section>

      <section className="stats" aria-label="At a glance">
        {stats.map(({ id, label, value, icon: Icon, to }) => (
          <button key={id} className="stat" onClick={() => go(to)}>
            <Icon size={26} strokeWidth={1.7} aria-hidden="true" />
            <span>{label}</span>
            <strong>{value ?? "\u2013"}</strong>
          </button>
        ))}
        <div className="stat static">
          <ShieldCheck size={26} strokeWidth={1.7} aria-hidden="true" />
          <span>Trusted lender</span>
          <strong className={me.trustedLender ? "yes" : ""}>{me.trustedLender ? "Yes" : "Not yet"}</strong>
        </div>
      </section>

      <div className="two-col">
        <section className="panel" aria-labelledby="qa-h">
          <h2 id="qa-h">Quick actions</h2>
          <div className="qa">
            <button className="btn primary block" onClick={onAddTool}><Plus size={19} /> List a tool</button>
            <button className="btn outline block" onClick={() => go("browse")}><Search size={19} /> Browse tools</button>
            <button className="btn outline block" onClick={() => go("requests")}><RefreshCw size={19} /> View my requests</button>
          </div>
        </section>

        <section className="panel" aria-labelledby="ra-h">
          <h2 id="ra-h">Recent activity</h2>
          {activity === null ? (
            <p className="muted">Loading&hellip;</p>
          ) : activity.length === 0 ? (
            <p className="muted">Nothing yet. Requests, approvals and returns will show up here.</p>
          ) : (
            <ol className="timeline">
              {activity.map((a) => (
                <li key={a.id} className={`tl ${a.kind}`}>
                  <span className="tl-icon">{ACTIVITY_ICON[a.kind]}</span>
                  <span className="tl-text">
                    <strong>{a.title}</strong>
                    <small className="muted">{a.detail}</small>
                  </span>
                  <time className="muted small">{relativeTime(a.at)}</time>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section aria-labelledby="yl-h">
        <div className="sec-head">
          <h2 id="yl-h">Your listings</h2>
          {listings && listings.length > 0 && (
            <button className="link" onClick={() => go("listings")}>View all <ArrowRight size={16} /></button>
          )}
        </div>
        {listings === undefined ? (
          <p className="muted">Loading&hellip;</p>
        ) : listings.length === 0 ? (
          <button className="add-card" onClick={onAddTool}>
            <Plus size={22} /> List your first tool
          </button>
        ) : (
          <ul className="mini-grid">
            {listings.slice(0, 3).map((t) => (
              <li key={t._id} className="mini-card">
                <CategoryTile category={t.category} />
                <span>
                  <strong>{t.name}</strong>
                  <small className="muted">{t.category}</small>
                </span>
                <span className={`pill ${t.availableNow ? "available" : "out"}`}>{t.availableNow ? "Available" : "Out on loan"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="safe">
        <BadgeCheck size={30} aria-hidden="true" />
        <span>
          <strong>Your details stay private</strong>
          <small>Neighbours see your name only. Your email is never shown to them.</small>
        </span>
      </section>
    </div>
  );
}
