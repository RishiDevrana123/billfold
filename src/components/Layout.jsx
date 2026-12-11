import { Link } from "react-router-dom";

export function Logo({ compact: isCompact = false }) {
  return (
    <Link className="logo" to="/" aria-label="billfold — home">
      <span className="logo-mark" aria-hidden="true">
        b
      </span>
      {!isCompact && <span className="logo-word">billfold</span>}
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Logo />
        <nav className="site-nav" aria-label="Main navigation">
          <a href="/#levers">How it works</a>
          <a href="/#method">The math</a>
          <a href="/#faq">FAQ</a>
        </nav>
        <Link className="button button-small" to="/analyze">
          Analyze my bill <span aria-hidden="true">→</span>
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>Find your LLM bill&apos;s cheaper twin. Built for the Meterline Web Development Intern assignment.</p>
        </div>
        <div>
          <h2 className="footer-heading">Product</h2>
          <Link to="/analyze">Analyzer</Link>
          <Link to="/#levers">The four levers</Link>
          <Link to="/#method">Pricing method</Link>
        </div>
        <div>
          <h2 className="footer-heading">Honesty</h2>
          <Link to="/#faq">Honest savings</Link>
          <Link to="/#method">Sources &amp; dates</Link>
          <Link to="/#faq">No login, no lock-in</Link>
        </div>
        <div className="footer-note">
          <p className="stamp">PRICES CHECKED 11 DEC 2026</p>
          <p>List prices move. Every number in a report is traceable to the provider page listed in the repository.</p>
        </div>
      </div>
      <div className="shell footer-bottom">
        <span>© {new Date().getFullYear()} Billfold</span>
        <span>Built with React, Express and plain JavaScript.</span>
      </div>
    </footer>
  );
}

export function SkipLink() {
  return (
    <a className="skip-link" href="#main">
      Skip to content
    </a>
  );
}
