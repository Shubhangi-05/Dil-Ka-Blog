import { lazy } from "react";
import { palettes, readingStyle } from "../../features/blog/components/design";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { Alert, Button, LinearProgress, Box } from "@mui/material";
import { api, ApiError, type Page } from "../../app/api";
import type { Blog } from "../../features/blog/types/blog.types";
import type { Post } from "../../features/blog/types/post.types";
import type { SupportedLanguage } from "../../features/blog/types/translation.types";
import NotFoundPage from "../../features/blog/pages/NotFoundPage";
const Publication = lazy(
  () => import("../../features/blog/components/Publication"),
);
const pages = {
  Home: lazy(() => import("../../features/blog/pages/BlogHomePage")),
  About: lazy(() => import("../../features/blog/pages/BlogAboutPage")),
  Post: lazy(() => import("../../features/blog/pages/BlogPostPage")),
  Posts: lazy(() => import("../../features/blog/pages/BlogPostsPage")),
  Tag: lazy(() => import("../../features/blog/pages/BlogTagPage")),
};
type Site = Pick<
  Blog,
  "id" | "slug" | "template" | "defaultLanguage" | "design"
> & {
  language: SupportedLanguage;
  name: string;
  description: string;
  about: string;
};
type Article = Pick<
  Post,
  "id" | "slug" | "tags" | "publishedAt" | "isFeatured" | "coverImageUrl"
> & {
  language: SupportedLanguage;
  title: string;
  excerpt: string;
  content?: string;
};
export default function Reader({ page }: { page: keyof typeof pages }) {
  const { blogSlug = "", tag, postSlug } = useParams();
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? "en";
  const base = "/public/blogs/" + encodeURIComponent(blogSlug);
  const site = useQuery({
    queryKey: [base, language],
    queryFn: () => api<Site>(base + "?language=" + language),
  });
  const feed = useInfiniteQuery({
    queryKey: [base, language, page, tag, postSlug],
    enabled: page !== "About",
    initialPageParam: "",
    queryFn: async ({ pageParam }): Promise<Page<Article>> => {
      const params = new URLSearchParams({ language, limit: "24" });
      if (pageParam) params.set("cursor", pageParam);
      if (tag) params.set("tag", tag);
      if (postSlug)
        return {
          items: [
            await api<Article>(
              base + "/posts/" + encodeURIComponent(postSlug) + "?" + params,
            ),
          ],
          nextCursor: null,
        };
      return api(base + "/posts?" + params);
    },
    getNextPageParam: (last) => last.nextCursor,
  });
  const error = site.error || feed.error;
  if (error instanceof ApiError && error.status === 404)
    return <NotFoundPage />;
  if (error)
    return (
      <Alert
        severity="error"
        action={<Button onClick={() => location.reload()}>Retry</Button>}
      >
        {error.message}
      </Alert>
    );
  if (!site.data || (!feed.data && page !== "About")) return <LinearProgress />;
  const { id, slug, template, defaultLanguage, design, ...edition } = site.data;
  const blog: Blog = {
    id,
    slug,
    template,
    defaultLanguage,
    translations: [{ ...edition, status: "published" }],
  };
  const posts = (feed.data?.pages ?? [])
    .flatMap((p) => p.items)
    .map(({ title, excerpt, content = "", language: lang, ...fields }) => {
      const translation = {
        title,
        excerpt,
        content,
        language: lang,
        status: "published" as const,
      };
      const post: Post = {
        ...fields,
        blogId: id,
        status: "published",
        defaultLanguage: lang,
        translations: [translation],
      };
      return { post, translation, isFallback: lang !== language };
    });
  const Content = pages[page];
  return (
    <Box
      component="main"
      lang={edition.language}
      sx={
        design?.sections
          ? { backgroundColor: palettes[design.palette][0] }
          : readingStyle(design)
      }
    >
      <title>
        {[postSlug && posts[0]?.translation.title, edition.name]
          .filter(Boolean)
          .join(" · ")}
      </title>
      <meta
        name="description"
        content={postSlug ? posts[0]?.translation.excerpt : edition.description}
      />
      {design?.sections ? (
        <Publication
          design={design}
          blog={blog}
          edition={edition}
          posts={posts}
          page={page}
          tag={tag}
        />
      ) : (
        <Content blog={blog} posts={posts} tag={tag} />
      )}
      {feed.hasNextPage && (
        <Box sx={{ textAlign: "center", p: 3 }}>
          <Button
            disabled={feed.isFetching}
            onClick={() => feed.fetchNextPage()}
          >
            {language === "hi" ? "और पढ़ें" : "Load more"}
          </Button>
        </Box>
      )}
    </Box>
  );
}
