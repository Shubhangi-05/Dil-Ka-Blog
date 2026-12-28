import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import {
  Alert,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import type { Blog } from "../../blog/types/blog.types";
import type { Post } from "../../blog/types/post.types";
import { api, client } from "../../../app/api";
import RichTextEditor from "../components/RichTextEditor";
import RichContent from "../../blog/components/RichContent";

export default function Translation({
  blog,
  post,
}: {
  blog: Blog;
  post?: Post;
}) {
  const parent = post ?? blog;
  const lang = parent.defaultLanguage === "hi" ? "en" : "hi";
  const original = parent.translations.find(
    (t) => t.language === parent.defaultLanguage,
  )!;
  const entry = parent.translations.find((t) => t.language === lang);
  const [title, setTitle] = useState(
    (entry && ("title" in entry ? entry.title : entry.name)) || "",
  );
  const [summary, setSummary] = useState(
    (entry && ("excerpt" in entry ? entry.excerpt : entry.description)) || "",
  );
  const [body, setBody] = useState(
    (entry && ("content" in entry ? entry.content : entry.about)) || "",
  );
  const path = (post ? "/posts/" : "/blogs/") + parent.id + "/translations";
  const item = path + "/" + lang;
  const action = useMutation({
    mutationFn: async (mode: string) => {
      if (mode === "delete") {
        await api(item, "DELETE");
        setTitle("");
        setBody("");
        setSummary("");
        return;
      }
      if (mode === "publish" || mode === "unpublish") {
        await api(item + "/" + mode, "PATCH");
        return;
      }
      await api(entry ? item : path, entry ? "PATCH" : "POST", {
        ...(!entry && { language: lang }),
        ...(post
          ? { title, excerpt: summary, content: body }
          : { name: title, description: summary, about: body }),
      });
    },
    onSuccess: () => client.invalidateQueries(),
  });
  const dirty =
    entry &&
    (title !== ("title" in entry ? entry.title : entry.name) ||
      summary !== ("excerpt" in entry ? entry.excerpt : entry.description) ||
      body !== ("content" in entry ? entry.content : entry.about));
  return (
    <Stack spacing={2}>
      <Button
        sx={{ alignSelf: "start" }}
        component={Link}
        to={"/studio/blogs/" + blog.id}
      >
        ← Back to blog
      </Button>
      <Typography variant="h4" sx={{ fontFamily: "Georgia" }}>
        Translate into {lang === "hi" ? "Hindi" : "English"}
      </Typography>
      <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
        <Paper
          variant="outlined"
          sx={{ flex: 1, p: 3, minWidth: 0, overflowWrap: "anywhere" }}
        >
          <Typography variant="overline">
            Original · {parent.defaultLanguage}
          </Typography>
          <Typography variant="h5">
            {"title" in original ? original.title : original.name}
          </Typography>
          <Typography sx={{ my: 2 }}>
            {"excerpt" in original ? original.excerpt : original.description}
          </Typography>
          {"content" in original ? (
            <RichContent content={original.content} />
          ) : (
            original.about
          )}
        </Paper>
        <Stack spacing={2} sx={{ flex: 1, minWidth: 0 }}>
          <Typography>
            {entry?.status === "published"
              ? "Published · edits will go live when saved"
              : "Draft"}
          </Typography>
          <TextField
            label={post ? "Title" : "Name"}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <TextField
            label={post ? "Excerpt" : "Description"}
            multiline
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
          {post ? (
            <RichTextEditor value={body} onChange={setBody} />
          ) : (
            <TextField
              label="About"
              multiline
              minRows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          )}
          {action.error && (
            <Alert severity="error">{action.error.message}</Alert>
          )}
          {action.isSuccess && !dirty && (
            <Alert severity="success">Translation updated</Alert>
          )}
          <Button
            variant="contained"
            disabled={
              action.isPending ||
              !title.trim() ||
              (!!post && (!body || body === "<p></p>"))
            }
            onClick={() => action.mutate("save")}
          >
            Save translation
          </Button>
          {entry && (
            <>
              <Button
                disabled={action.isPending || dirty}
                onClick={() =>
                  action.mutate(
                    entry.status === "published" ? "unpublish" : "publish",
                  )
                }
              >
                {entry.status === "published"
                  ? "Unpublish translation"
                  : "Publish translation"}
              </Button>
              <Button
                color="error"
                disabled={action.isPending}
                onClick={() => {
                  if (confirm("Delete this translation?"))
                    action.mutate("delete");
                }}
              >
                Delete translation
              </Button>
            </>
          )}
        </Stack>
      </Stack>
    </Stack>
  );
}
