import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import {
  Alert,
  Button,
  Chip,
  Paper,
  Stack,
  Typography,
  TextField,
  LinearProgress,
  Box,
} from "@mui/material";
import { api, client, type Page } from "../../../app/api";
import type { Blog } from "../../blog/types/blog.types";
import type { Post } from "../../blog/types/post.types";

const row = { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1 };
function original<T extends { language: string }>(item: {
  translations: T[];
  defaultLanguage: string;
}) {
  return item.translations.find((t) => t.language === item.defaultLanguage);
}
export default function Dashboard({
  blogs,
  name,
}: {
  blogs: Blog[];
  name: string;
}) {
  return (
    <Stack spacing={3}>
      <Box sx={{ ...row, py: 4 }}>
        <Box sx={{ flex: "1 1 300px" }}>
          <Typography color="primary" variant="overline">
            Writer’s studio
          </Typography>
          <Typography
            component="h1"
            variant="h3"
            sx={{ fontFamily: "Georgia" }}
          >
            Welcome, {name}
          </Typography>
        </Box>
        <Button
          component={Link}
          variant="contained"
          size="large"
          to="/studio/blogs/new"
        >
          Create blog
        </Button>
      </Box>
      {!blogs.length && (
        <Paper variant="outlined" sx={{ p: 5 }}>
          <Typography variant="h5">Your first story starts here.</Typography>
          <Typography sx={{ mt: 1 }}>
            Create a blog, choose a design and write in English or Hindi. You
            decide when it goes live.
          </Typography>
        </Paper>
      )}
      {blogs.map((b) => (
        <Paper variant="outlined" key={b.id} sx={{ ...row, p: 3 }}>
          <Box sx={{ flex: "1 1 240px" }}>
            <Typography variant="h5" sx={{ fontFamily: "Georgia" }}>
              {original(b)?.name}
            </Typography>
            <Typography color="text.secondary">
              /{b.slug} · {b.template} · {b.defaultLanguage.toUpperCase()}
            </Typography>
          </Box>
          <Chip
            label={original(b)?.status === "published" ? "Live" : "Private"}
          />
          <Button component={Link} to={"/studio/blogs/" + b.id}>
            Manage
          </Button>
          <Button
            component={Link}
            variant="outlined"
            to={"/studio/blogs/" + b.id + "/posts/new"}
          >
            Write a post
          </Button>
        </Paper>
      ))}
    </Stack>
  );
}
export function Library({ blog }: { blog: Blog }) {
  const root = "/studio/blogs/" + blog.id;
  const url = "/blogs/" + blog.id;
  const live = original(blog)?.status === "published";
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const list = useInfiniteQuery({
    queryKey: ["posts", blog.id, search, filter],
    initialPageParam: "",
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ search, limit: "12" });
      if (filter) params.set("status", filter);
      if (pageParam) params.set("cursor", pageParam);
      return api<Page<Post>>(url + "/posts?" + params);
    },
    getNextPageParam: (p) => p.nextCursor,
  });
  const change = useMutation({
    mutationFn: ({ path, method }: { path: string; method: string }) =>
      api(path, method),
    onSuccess: async (_, a) => {
      if (a.path === url) navigate("/studio");
      await client.invalidateQueries();
    },
  });
  function remove(path: string, label: string) {
    if (confirm("Permanently delete " + label + "? This cannot be undone."))
      change.mutate({ path, method: "DELETE" });
  }
  const posts = list.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <Stack spacing={2.5}>
      <Box sx={row}>
        <Typography
          component="h1"
          variant="h4"
          sx={{ mr: "auto", fontFamily: "Georgia" }}
        >
          {original(blog)?.name}
        </Typography>
        {live && (
          <Button component={Link} to={"/blog/" + blog.slug}>
            View blog
          </Button>
        )}
        <Button
          variant="outlined"
          disabled={change.isPending}
          onClick={() =>
            change.mutate({
              path: url + (live ? "/unpublish" : "/publish"),
              method: "PATCH",
            })
          }
        >
          {live ? "Unpublish blog" : "Publish blog"}
        </Button>
        <Button component={Link} to={root + "/posts/new"} variant="contained">
          New post
        </Button>
      </Box>
      {!live && (
        <Alert severity="info">
          Your blog is private. Publish it to make published posts visible to
          readers.
        </Alert>
      )}
      {change.error && <Alert severity="error">{change.error.message}</Alert>}
      <Box sx={row}>
        {["settings", "template", "translations"].map((item) => (
          <Button key={item} component={Link} to={root + "/" + item}>
            {item}
          </Button>
        ))}
      </Box>
      <Box
        component="form"
        sx={row}
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(String(new FormData(e.currentTarget).get("search")));
        }}
      >
        <TextField
          name="search"
          size="small"
          label="Find posts"
          type="search"
          onChange={(e) => {
            if (!e.target.value) setSearch("");
          }}
        />
        <Button type="submit">Search</Button>
        {["", "draft", "published"].map((s) => (
          <Button
            key={s}
            variant={s === filter ? "contained" : "text"}
            onClick={() => setFilter(s)}
          >
            {s || "All"}
          </Button>
        ))}
      </Box>
      {list.isPending ? (
        <LinearProgress />
      ) : list.error ? (
        <Alert severity="error">{list.error.message}</Alert>
      ) : !posts.length ? (
        <Typography>No posts here yet.</Typography>
      ) : null}
      {posts.map((p) => (
        <Paper key={p.id} variant="outlined" sx={{ ...row, p: 2 }}>
          <Box sx={{ flex: "1 1 220px" }}>
            <Typography variant="h6">{original(p)?.title}</Typography>
            <Typography color="text.secondary" variant="body2">
              {p.tags.join(" · ")}
            </Typography>
          </Box>
          <Chip label={p.status} />
          {live && p.status === "published" && (
            <Button
              component={Link}
              to={"/blog/" + blog.slug + "/posts/" + p.slug}
            >
              Read
            </Button>
          )}
          <Button component={Link} to={root + "/posts/" + p.id + "/edit"}>
            Edit
          </Button>
          <Button
            component={Link}
            to={root + "/posts/" + p.id + "/translations"}
          >
            Translate
          </Button>
          <Button
            disabled={change.isPending}
            onClick={() => remove("/posts/" + p.id, "this post")}
          >
            Delete
          </Button>
        </Paper>
      ))}
      {list.hasNextPage && (
        <Button disabled={list.isFetching} onClick={() => list.fetchNextPage()}>
          Load more
        </Button>
      )}
      <Box>
        <Button
          color="error"
          size="small"
          disabled={change.isPending}
          onClick={() => remove(url, "this blog and all its posts")}
        >
          Delete blog
        </Button>
      </Box>
    </Stack>
  );
}
