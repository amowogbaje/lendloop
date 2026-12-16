import { AuthButton } from "@/components/AuthButton";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { Logo } from "@/components/Logo";
import { PublicShelf } from "@/components/PublicShelf";

// Public page: name, tagline, read-only list (name and category only), sign-in button.
export default function Home() {
  return (
    <main className="landing">
      <header className="lnav">
        <Logo />
        <nav className="lnav-links" aria-label="Sections">
          <a href="#shelf">Explore tools</a>
          <a href="#how">How it works</a>
        </nav>
        <AuthButton label="Sign in" variant="outline" />
      </header>

      <Hero />

      <section id="shelf" className="shelf-section" aria-labelledby="shelf-h">
        <h2 id="shelf-h">Available tools</h2>
        <PublicShelf />
        <p className="muted small">Sign in to see who lends what and to request a tool.</p>
      </section>

      <HowItWorks />

      <footer className="lfoot">
        <Logo />
        <span className="muted">Share. Borrow. Belong.</span>
      </footer>
    </main>
  );
}
