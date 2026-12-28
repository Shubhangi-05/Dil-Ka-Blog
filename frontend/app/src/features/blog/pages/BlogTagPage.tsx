import PoetryTagPage from "../../templates/poetry/pages/PoetryTagPage";
import TechnicalTagPage from "../../templates/technical/pages/TechnicalTagPage";
import JournalTagPage from "../../templates/journal/pages/JournalTagPage";
import type { ReaderProps } from "../types/reader";
function BlogTagPage({ blog, posts: localizedPosts, tag }: ReaderProps) {
  switch (blog.template) {
    case "poetry":
      return (
        <PoetryTagPage blog={blog} tag={tag ?? ""} posts={localizedPosts} />
      );

    case "technical":
      return (
        <TechnicalTagPage blog={blog} tag={tag ?? ""} posts={localizedPosts} />
      );

    case "journal":
      return <JournalTagPage blog={blog} posts={localizedPosts} />;

    default:
      return <div>Unsupported blog template.</div>;
  }
}

export default BlogTagPage;
