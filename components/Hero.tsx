import { ArrowRight, Check, Drill } from "lucide-react";
import { HeroScene } from "./Art";
import { AuthButton } from "./AuthButton";

export function Hero() {
  return (
    <section className="lhero">
      <div className="lhero-copy">
        <h1>
          Why buy, when you can <span className="swash">borrow?</span>
        </h1>
        <p className="lede">Share tools, save money and build a stronger neighbourhood.</p>
        <div className="cta-row">
          <a className="btn primary" href="#shelf">
            Explore available tools <ArrowRight size={18} />
          </a>
          <AuthButton variant="outline" />
        </div>
      </div>

      <div className="hero-art">
        <HeroScene />
        <div className="glass g1" aria-hidden="true">
          <span className="ctile sm hue-amber"><Drill size={20} strokeWidth={1.8} /></span>
          <span><strong>Cordless drill</strong><small>Available this weekend</small></span>
        </div>
        <div className="glass g2" aria-hidden="true">
          <span className="g-check"><Check size={16} strokeWidth={3} /></span>
          <span><strong>Request approved</strong><small>Fri 20 to Sun 22 Dec</small></span>
        </div>
      </div>
    </section>
  );
}
