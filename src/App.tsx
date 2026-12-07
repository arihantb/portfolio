import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { Home } from "./pages/Home";

const LeetCodeProblem = lazy(() => import("./pages/LeetCodeProblem"));
const Patterns = lazy(() => import("./pages/Patterns"));
const PatternCategory = lazy(() => import("./pages/PatternCategory"));
const NotFound = lazy(() => import("./pages/NotFound"));

/** Old URLs were /problem/leetcode/:id. */
const LegacyProblemRedirect = () => {
  const { id } = useParams();
  return <Navigate to={`/leetcode/${id}`} replace />;
};

/** Scroll to the top on navigation, or to the #hash target if there is one. (On the home page
    the camera owns the scroll position: there, sections' anchors are handled by lib/deeplinks.) */
const ScrollManager = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (pathname === "/") return;
    if (hash) {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return null;
};

export const App = () => (
  <>
    <ScrollManager />
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/leetcode/:id" element={<LeetCodeProblem />} />
        <Route path="/problem/:category/:id" element={<LegacyProblemRedirect />} />
        <Route path="/patterns" element={<Patterns />} />
        <Route path="/patterns/:category" element={<PatternCategory />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </>
);
