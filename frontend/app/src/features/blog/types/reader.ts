import type { Blog } from "./blog.types";
import type { LocalizedPost } from "./post.types";
export interface ReaderProps {
  blog: Blog;
  posts: LocalizedPost[];
  tag?: string;
}
