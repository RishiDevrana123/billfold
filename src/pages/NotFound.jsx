import { Link } from "react-router-dom";
import { useDocumentTitle } from "../lib/hooks.js";

export default function NotFound() {
  useDocumentTitle("Page not found — Billfold");
  return (
    <main id="main" className="report-page">
      <div className="shell report-missing">
        <span className="stamp">404</span>
        <h1>This page isn’t on the receipt.</h1>
        <p>The link may be old, or the page may never have existed. The analyzer is still one click away.</p>
        <div className="hero-actions">
          <Link className="button button-large" to="/analyze">
            Analyze my workload <span aria-hidden="true">→</span>
          </Link>
          <Link className="button button-large button-ghost" to="/">
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
