import type { Post } from "../../blog/types/post.types";
import { mockPosts } from "../../blog/data/mockPosts";
const STORAGE_KEY = "dil-ka-blog-posts";

function getStoredPosts(): Post[] {
  try {
    const storedData = localStorage.getItem(STORAGE_KEY);

    if (!storedData) {
      return [];
    }

    return JSON.parse(storedData) as Post[];
  } catch (error) {
    console.error("Failed to read posts from localStorage", error);
    return [];
  }
}

function saveStoredPosts(posts: Post[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
}

export const postService = {
  getAll(): Post[] {
    return getStoredPosts();
  },

  getByBlogId(blogId: string): Post[] {
    return getStoredPosts().filter((post) => post.blogId === blogId);
  },

  getById(postId: string): Post | undefined {
    return getStoredPosts().find((post) => post.id === postId);
  },

  getByBlogAndId(blogId: string, postId: string): Post | undefined {
    return getStoredPosts().find(
      (post) => post.id === postId && post.blogId === blogId
    );
  },

  create(post: Post): Post {
    const posts = getStoredPosts();

    if (posts.some((existingPost) => existingPost.id === post.id)) {
      throw new Error(`Post with ID ${post.id} already exists`);
    }

    const updatedPosts = [...posts, post];
    saveStoredPosts(updatedPosts);

    return post;
  },

  update(postId: string, updates: Partial<Post>): Post {
    const posts = getStoredPosts();
    const postIndex = posts.findIndex((post) => post.id === postId);

    if (postIndex === -1) {
      throw new Error(`Post with ID ${postId} not found`);
    }

    const updatedPost: Post = {
      ...posts[postIndex],
      ...updates,
      id: posts[postIndex].id,
      blogId: posts[postIndex].blogId,
      updatedAt: new Date().toISOString(),
    };

    const updatedPosts = [...posts];
    updatedPosts[postIndex] = updatedPost;

    saveStoredPosts(updatedPosts);

    return updatedPost;
  },

  delete(postId: string): void {
    const posts = getStoredPosts();
    const updatedPosts = posts.filter((post) => post.id !== postId);

    if (updatedPosts.length === posts.length) {
      throw new Error(`Post with ID ${postId} not found`);
    }

    saveStoredPosts(updatedPosts);
  },
};
export function initializePosts(): void {
  const existingData = localStorage.getItem(STORAGE_KEY);

  if (existingData !== null) {
    return;
  }

  saveStoredPosts(mockPosts);
}