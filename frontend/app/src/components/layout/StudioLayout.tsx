import { lazy, Suspense } from "react";
import { Link, Routes, Route, Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Container,
  Stack,
  Typography,
  Button,
  LinearProgress,
  Box,
} from "@mui/material";
import { api, signOut } from "../../app/api";
import type { Blog } from "../../features/blog/types/blog.types";
import type { Post } from "../../features/blog/types/post.types";
import NotFound from "../../features/blog/pages/NotFoundPage";
import Dashboard, {
  Library,
} from "../../features/studio/pages/StudioDashboardPage";
import BlogForm from "../../features/studio/pages/StudioCreateBlogPage";
const Editor = lazy(
  () => import("../../features/studio/pages/StudioPostEditorPage"),
);
const Translation = lazy(
  () => import("../../features/studio/pages/StudioBlogTranslationsPage"),
);
const Designs = lazy(
  () => import("../../features/studio/pages/TemplateSelectorPage"),
);

function Workspace({ blogs }: { blogs: Blog[] }) {
  const { id } = useParams();
  const blog = blogs.find((b) => b.id === id);
  if (!blog) return <NotFound />;
  return (
    <Routes key={id}>
      <Route index element={<Library blog={blog} />} />
      <Route path="posts" element={<Library blog={blog} />} />
      <Route path="settings" element={<BlogForm blog={blog} />} />
      <Route path="template" element={<Designs blog={blog} />} />
      <Route path="translations" element={<Translation blog={blog} />} />
      <Route path="posts/new" element={<Editor blog={blog} />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
function Existing({
  blogs,
  translate = false,
}: {
  blogs: Blog[];
  translate?: boolean;
}) {
  const { postId, id } = useParams();
  const post = useQuery({
    queryKey: ["post", postId],
    queryFn: () => api<Post>("/posts/" + postId),
  });
  if (post.isPending) return <LinearProgress />;
  if (post.error) return <Alert severity="error">{post.error.message}</Alert>;
  const blog = blogs.find((b) => b.id === post.data.blogId);
  if (!blog || (id && blog.id !== id)) return <NotFound />;
  return translate ? (
    <Translation key={postId} blog={blog} post={post.data} />
  ) : (
    <Editor key={postId} blog={blog} existingPost={post.data} />
  );
}
export default function Studio() {
  const enabled = !!sessionStorage.getItem("dkb-token");
  const user = useQuery({
    queryKey: ["me"],
    enabled,
    queryFn: () => api<{ name: string }>("/auth/me"),
  });
  const blogs = useQuery({
    queryKey: ["blogs"],
    enabled,
    queryFn: () => api<Blog[]>("/blogs"),
  });
  if (!enabled) return <Navigate to="/login" replace />;
  const error = user.error || blogs.error;
  return (
    <>
      <Box
        component="header"
        sx={{
          bgcolor: "background.paper",
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Container maxWidth="lg">
          <Stack
            direction="row"
            sx={{ alignItems: "center", gap: 1, flexWrap: "wrap", py: 2 }}
          >
            <Typography
              component={Link}
              to="/studio"
              color="primary"
              sx={{ fontWeight: 800, textDecoration: "none", mr: "auto" }}
            >
              ♥ &nbsp; Dil Ka Blog
            </Typography>
            <Button component={Link} to="/studio/blogs">
              My blogs
            </Button>
            <Button onClick={signOut}>Sign out</Button>
          </Stack>
        </Container>
      </Box>
      <Container component="main" sx={{ py: 4 }}>
        <Suspense fallback={<LinearProgress />}>
          {error ? (
            <Alert
              severity="error"
              action={<Button onClick={() => location.reload()}>Retry</Button>}
            >
              {error.message}
            </Alert>
          ) : !user.data || !blogs.data ? (
            <LinearProgress />
          ) : (
            <Routes>
              {["/", "blogs", "posts", "posts/new"].map((path) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    <Dashboard name={user.data.name} blogs={blogs.data!} />
                  }
                />
              ))}
              <Route path="blogs/new" element={<BlogForm />} />
              <Route
                path="blogs/:id/posts/:postId/edit"
                element={<Existing blogs={blogs.data} />}
              />
              <Route
                path="posts/:postId/edit"
                element={<Existing blogs={blogs.data} />}
              />
              <Route
                path="blogs/:id/posts/:postId/translations"
                element={<Existing blogs={blogs.data} translate />}
              />
              <Route
                path="blogs/:id/*"
                element={<Workspace blogs={blogs.data} />}
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          )}
        </Suspense>
      </Container>
    </>
  );
}
