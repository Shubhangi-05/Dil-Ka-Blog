import type { Blog } from "../../blog/types/blog.types";
import { mockBlogs } from "../../blog/data/mockBlogs";

const BLOGS_STORAGE_KEY = "dil-ka-blog-blogs";

export const blogService = {
  getAll(): Blog[] {
    const storedBlogs = localStorage.getItem(BLOGS_STORAGE_KEY);

    if (storedBlogs === null) {
      localStorage.setItem(
        BLOGS_STORAGE_KEY,
        JSON.stringify(mockBlogs)
      );

      return mockBlogs;
    }

    return JSON.parse(storedBlogs);
  },

  getById(id: string): Blog | undefined {
    return this.getAll().find((blog) => blog.id === id);
  },

  getByUserId(userId: string): Blog[] {
    return this.getAll().filter((blog) => blog.ownerId === userId);
  },

  getBySlug(slug: string): Blog | undefined {
    return this.getAll().find((blog) => blog.slug === slug);
  },

  create(blog: Blog): Blog {
    const blogs = this.getAll();

    blogs.push(blog);

    localStorage.setItem(
      BLOGS_STORAGE_KEY,
      JSON.stringify(blogs)
    );

    return blog;
  },

  update(updatedBlog: Blog): Blog {
    const blogs = this.getAll();

    const updatedBlogs = blogs.map((blog) =>
      blog.id === updatedBlog.id ? updatedBlog : blog
    );

    localStorage.setItem(
      BLOGS_STORAGE_KEY,
      JSON.stringify(updatedBlogs)
    );

    return updatedBlog;
  },

  delete(id: string): void {
    const blogs = this.getAll().filter((blog) => blog.id !== id);

    localStorage.setItem(
      BLOGS_STORAGE_KEY,
      JSON.stringify(blogs)
    );
  },
};