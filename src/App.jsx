import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { SiteFooter, SiteHeader, SkipLink } from "./components/Layout.jsx";
import Landing from "./pages/Landing.jsx";
import NotFound from "./pages/NotFound.jsx";
import Report from "./pages/Report.jsx";
import "./styles.css";

// The analyzer pulls in the zod validation schema, which the public report and
// landing page never need. Keep it in its own chunk so a shared report loads
// less JavaScript on mobile.
const Analyze = lazy(() => import("./pages/Analyze.jsx"));

function ScrollManager() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname, location.hash]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <SkipLink />
      <ScrollManager />
      <SiteHeader />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/analyze"
          element={
            <Suspense
              fallback={
                <main id="main" className="shell page-loading">
                  <p className="eyebrow">Loading analyzer</p>
                  <p>Getting the cost form ready…</p>
                </main>
              }
            >
              <Analyze />
            </Suspense>
          }
        />
        <Route path="/r/:id" element={<Report />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <SiteFooter />
    </BrowserRouter>
  );
}
