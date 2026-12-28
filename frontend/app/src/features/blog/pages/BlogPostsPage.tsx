import PoetryPostsPage from "../../templates/poetry/pages/PoetryPostsPage";
import TechnicalPostsPage from "../../templates/technical/pages/TechnicalPostsPage";
import JournalPostsPage from "../../templates/journal/pages/JournalPostsPage";
import type { ReaderProps } from "../types/reader";
function BlogPostsPage({ blog, posts: localizedPosts }: ReaderProps) {
  switch (blog.template) {
    case "poetry":
      return <PoetryPostsPage blog={blog} posts={localizedPosts} />;

    case "technical":
      return <TechnicalPostsPage blog={blog} posts={localizedPosts} />;

    case "journal":
      return <JournalPostsPage blog={blog} posts={localizedPosts} />;

    default:
      return <div>Unsupported blog template.</div>;
  }
}

export default BlogPostsPage;
