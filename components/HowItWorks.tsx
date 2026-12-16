import { Handshake, Search, ShieldCheck, Users } from "lucide-react";
import { AuthButton } from "./AuthButton";

const STEPS = [
  { icon: Search, title: "Find a tool", text: "Browse what your neighbours have on the shelf." },
  { icon: Handshake, title: "Request to borrow", text: "Pick the days you need it. The owner approves or declines." },
  { icon: ShieldCheck, title: "Get approval", text: "Collect it, use it, and hand it back when you are done." },
];

export function HowItWorks() {
  return (
    <section id="how" className="how">
      <div className="how-card">
        <h2>How LendLoop works</h2>
        <p className="muted">Simple. Safe. Community-driven.</p>
        <ol className="steps">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title}>
              <span className="step-n">{i + 1}</span>
              <Icon size={26} strokeWidth={1.7} aria-hidden="true" />
              <strong>{title}</strong>
              <span className="muted">{text}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="join-card">
        <Users size={40} strokeWidth={1.5} aria-hidden="true" />
        <h2>Together, we can make more with less.</h2>
        <AuthButton label="Join LendLoop today" variant="light" />
      </div>
    </section>
  );
}
