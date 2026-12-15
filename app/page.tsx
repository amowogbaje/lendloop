import { AuthButton } from "@/components/AuthButton";
import { Logo } from "@/components/Logo";
import { PublicShelf } from "@/components/PublicShelf";

// Public page: name, tagline, read-only list (name + category only), sign-in button.
export default function Home() {
  return (
    <main className="wrap">
      <header className="bar">
        <Logo />
        <AuthButton />
      </header>

      <section className="hero">
        <h1>Borrow the drill. Lend the ladder.</h1>
        <p className="lede">
          LendLoop is a tool shelf shared by the people on your street. List what sits idle in your
          garage, and borrow what you only need once.
        </p>
      </section>

      <section aria-labelledby="shelf-heading">
        <h2 id="shelf-heading">On the shelf right now</h2>
        <PublicShelf />
        <p className="muted small">Sign in to see who lends what and to request a tool.</p>
      </section>
    </main>
  );
}
