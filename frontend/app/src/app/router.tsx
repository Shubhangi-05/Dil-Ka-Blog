import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { LinearProgress } from "@mui/material";
import NotFoundPage from "../features/blog/pages/NotFoundPage";
const Studio = lazy(() => import("../components/layout/StudioLayout"));
const Reader = lazy(() => import("../components/layout/PublicLayout"));
const Auth = lazy(() => import("../features/auth/pages/LoginPage"));
export default function AppRouter() {
  return (
    <Suspense fallback={<LinearProgress />}>
      <Routes>
        <Route
          path="/"
          element={
            <Navigate
              replace
              to={sessionStorage.getItem("dkb-token") ? "/studio" : "/login"}
            />
          }
        />
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth register />} />
        <Route path="/studio/*" element={<Studio />} />
        <Route path="/blog/:blogSlug" element={<Reader page="Home" />} />
        <Route path="/blog/:blogSlug/posts" element={<Reader page="Posts" />} />
        <Route
          path="/blog/:blogSlug/posts/:postSlug"
          element={<Reader page="Post" />}
        />
        <Route
          path="/blog/:blogSlug/tags/:tag"
          element={<Reader page="Tag" />}
        />
        <Route path="/blog/:blogSlug/about" element={<Reader page="About" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
