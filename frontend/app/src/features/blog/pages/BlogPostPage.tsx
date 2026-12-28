import PoetryPostPage from "../../templates/poetry/pages/PoetryPostPage";
import TechnicalPostPage from "../../templates/technical/pages/TechnicalPostPage";
import JournalPostPage from "../../templates/journal/pages/JournalPostPage";
import type { ReaderProps } from "../types/reader";
function BlogPostPage({
  blog,
  posts: [{ post, translation, isFallback }],
}: ReaderProps) {
  switch (blog.template) {
    case "poetry":
      return (
        <PoetryPostPage
          blog={blog}
          post={post}
          translation={translation}
          isFallback={isFallback}
        />
      );

    case "technical":
      return (
        <TechnicalPostPage
          blog={blog}
          post={post}
          translation={translation}
          isFallback={isFallback}
        />
      );

    case "journal":
      return (
        <JournalPostPage
          blog={blog}
          post={post}
          translation={translation}
          isFallback={isFallback}
        />
      );

    default:
      return <div>Unsupported blog template.</div>;
  }
}

export default BlogPostPage;
