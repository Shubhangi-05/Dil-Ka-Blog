import BlogRenderer from "../components/BlogRenderer";
import type { ReaderProps } from "../types/reader";
function BlogHomePage({ blog, posts: localizedPosts }: ReaderProps) {
  return <BlogRenderer blog={blog} posts={localizedPosts} />;
}

export default BlogHomePage;
