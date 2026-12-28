import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  LinearProgress,
} from "@mui/material";
import { api, client, type Page } from "../../../app/api";
import type { Blog, Design, Section } from "../../blog/types/blog.types";
import type { Post } from "../../blog/types/post.types";
import Publication from "../../blog/components/Publication";
import { palettes } from "../../blog/components/design";

const all: Section[] = ["intro", "featured", "posts", "topics", "about"];
const options = {
  template: ["journal", "poetry", "technical"],
  palette: Object.keys(palettes),
  font: ["serif", "sans", "mono"],
  spacing: ["relaxed", "compact"],
  hero: ["centered", "split", "minimal"],
  layout: ["grid", "list", "magazine"],
  corners: ["soft", "square", "round"],
};
const presets: Record<Design["template"], Design> = {
  journal: {
    template: "journal",
    font: "serif",
    palette: "clay",
    spacing: "relaxed",
    hero: "split",
    layout: "magazine",
    corners: "soft",
    sections: all,
  },
  technical: {
    template: "technical",
    font: "sans",
    palette: "indigo",
    spacing: "compact",
    hero: "minimal",
    layout: "list",
    corners: "square",
    sections: ["intro", "topics", "posts", "about"],
  },
  poetry: {
    template: "poetry",
    font: "serif",
    palette: "rose",
    spacing: "relaxed",
    hero: "centered",
    layout: "grid",
    corners: "round",
    sections: ["intro", "featured", "posts", "about"],
  },
};
export default function TemplateSelectorPage({ blog }: { blog: Blog }) {
  const navigate = useNavigate();
  const [history, setHistory] = useState<Design[]>(() => [
    {
      ...presets[blog.template],
      ...blog.design,
      sections: blog.design?.sections ?? presets[blog.template].sections,
    },
  ]);
  const [index, setIndex] = useState(0);
  const design = history[index];
  const sections = design.sections ?? all;
  const [brief, setBrief] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [width, setWidth] = useState("Desktop");
  const [page, setPage] = useState<"Home" | "Post" | "About">("Home");
  const [lang, setLang] = useState(blog.defaultLanguage);
  const [sample, setSample] = useState("");
  const [includeDrafts, setIncludeDrafts] = useState(false);
  const [drag, setDrag] = useState<Section>();
  const url = "/blogs/" + blog.id;
  const ai = useQuery({
    queryKey: ["ai"],
    queryFn: () =>
      api<{ enabled: boolean; local: boolean; model: string }>("/ai/status"),
    refetchInterval: (q) =>
      q.state.data?.local && !q.state.data.enabled ? 4000 : false,
  });
  const source = useQuery({
    queryKey: ["preview", blog.id, includeDrafts],
    queryFn: () =>
      api<Page<Post>>(
        url + "/posts?limit=24" + (includeDrafts ? "" : "&status=published"),
      ),
  });
  const posts = (source.data?.items ?? [])
    .flatMap((post) => {
      const choices = post.translations.filter(
        (t) => includeDrafts || t.status === "published",
      );
      const translation =
        choices.find((t) => t.language === lang) ??
        choices.find((t) => t.language === post.defaultLanguage);
      return translation
        ? [{ post, translation, isFallback: translation.language !== lang }]
        : [];
    })
    .sort((a, b) =>
      (b.post.publishedAt ?? b.post.createdAt ?? "").localeCompare(
        a.post.publishedAt ?? a.post.createdAt ?? "",
      ),
    );
  const edition =
    blog.translations.find((t) => t.language === lang) ??
    blog.translations.find((t) => t.language === blog.defaultLanguage)!;
  function change(update: Partial<Design>) {
    const next = [
      ...history.slice(0, index + 1),
      { ...design, ...update },
    ].slice(-40);
    setHistory(next);
    setIndex(next.length - 1);
  }
  function move(section: Section, to: number) {
    const order = sections.filter((s) => s !== section);
    order.splice(to, 0, section);
    change({ sections: order });
  }
  async function submit(mode: "generate" | "apply") {
    setBusy(mode);
    setError("");
    try {
      if (mode === "generate") {
        const response = await api<Design>("/ai/suggest", "POST", {
          action: "Design",
          text: brief,
          current: index > 0 || blog.design ? design : null,
        });
        change(response);
        setPage("Home");
      } else {
        await api(url, "PATCH", { design });
        await client.invalidateQueries();
        navigate("/studio" + url);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  return (
    <Stack spacing={2}>
      <Box
        sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1 }}
      >
        <Box sx={{ mr: "auto" }}>
          <Button size="small" component={Link} to={"/studio" + url}>
            ← {edition.name}
          </Button>
          <Typography
            variant="h4"
            component="h1"
            sx={{ fontFamily: "Georgia" }}
          >
            Design studio
          </Typography>
        </Box>
        <Button disabled={!!busy || !index} onClick={() => setIndex(index - 1)}>
          Undo
        </Button>
        <Button
          disabled={!!busy || index === history.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          Redo
        </Button>
        <Button
          variant="contained"
          disabled={!!busy}
          onClick={() => submit("apply")}
        >
          {busy === "apply" ? "Saving…" : "Apply Template"}
        </Button>
      </Box>
      {error && <Alert severity="error">{error}</Alert>}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "330px minmax(0,1fr)" },
          gap: 2,
          alignItems: "start",
        }}
      >
        <Paper
          variant="outlined"
          sx={{ p: 2, maxHeight: { md: "78vh" }, overflowY: "auto" }}
        >
          <Stack
            component="fieldset"
            disabled={!!busy}
            spacing={2}
            sx={{ m: 0, p: 0, border: 0, minWidth: 0 }}
          >
            <Typography sx={{ fontWeight: 700 }} variant="subtitle1">
              ✦ Design with Kalam
            </Typography>
            <TextField
              label="Design brief"
              multiline
              minRows={3}
              value={brief}
              placeholder="A midnight poetry journal with centered titles and rounded story cards"
              onChange={(e) => setBrief(e.target.value)}
            />
            <Button
              disabled={!!busy || !brief.trim() || !ai.data?.enabled}
              variant="contained"
              onClick={() => submit("generate")}
            >
              {busy === "generate"
                ? "Designing…"
                : index || blog.design
                  ? "Refine design"
                  : "Generate design"}
            </Button>
            {busy === "generate" && <LinearProgress />}
            <Typography variant="caption">
              {ai.data?.enabled
                ? (ai.data.local ? "Local AI · " : "Configured provider · ") +
                  ai.data.model +
                  ". Only your brief and style choices are sent."
                : ai.data?.local
                  ? "Waiting for the local model…"
                  : "AI unavailable. You can still customize every option."}
            </Typography>
            <Typography variant="overline">Starting layouts</Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap" }}>
              {Object.values(presets).map((p) => (
                <Button
                  key={p.template}
                  size="small"
                  variant={design.template === p.template ? "outlined" : "text"}
                  onClick={() => change({ ...p, accent: null })}
                >
                  {p.template}
                </Button>
              ))}
            </Box>
            <Box
              sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}
            >
              {(Object.keys(options) as (keyof typeof options)[])
                .filter((k) => k !== "template")
                .map((k) => (
                  <TextField
                    key={k}
                    label={k}
                    select
                    size="small"
                    value={design[k]}
                    onChange={(e) =>
                      change({
                        [k]: e.target.value,
                        ...(k === "palette" ? { accent: null } : {}),
                      })
                    }
                  >
                    {options[k].map((v) => (
                      <MenuItem key={v} value={v}>
                        {v}
                      </MenuItem>
                    ))}
                  </TextField>
                ))}
            </Box>
            <label>
              Accent &nbsp;
              <input
                type="color"
                value={design.accent ?? palettes[design.palette][1]}
                onChange={(e) => change({ accent: e.target.value })}
              />
            </label>
            <Typography variant="overline">Homepage sections</Typography>
            <Box>
              {[...sections, ...all.filter((s) => !sections.includes(s))].map(
                (s, i) => (
                  <Box
                    key={s}
                    draggable={sections.includes(s)}
                    onDragStart={() => setDrag(s)}
                    onDragEnd={() => setDrag(undefined)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (drag && sections.includes(s)) move(drag, i);
                    }}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      borderBottom: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    <Checkbox
                      size="small"
                      slotProps={{ input: { "aria-label": "Show " + s } }}
                      checked={sections.includes(s)}
                      disabled={s === "posts" || !!busy}
                      onChange={(e) =>
                        change({
                          sections: e.target.checked
                            ? [...sections, s]
                            : sections.filter((x) => x !== s),
                        })
                      }
                    />
                    <Typography
                      sx={{ mr: "auto", textTransform: "capitalize" }}
                    >
                      {s}
                    </Typography>
                    {sections.includes(s) && (
                      <>
                        <IconButton
                          aria-label={"Move " + s + " up"}
                          disabled={!i}
                          onClick={() => move(s, i - 1)}
                        >
                          ↑
                        </IconButton>
                        <IconButton
                          aria-label={"Move " + s + " down"}
                          disabled={i === sections.length - 1}
                          onClick={() => move(s, i + 1)}
                        >
                          ↓
                        </IconButton>
                      </>
                    )}
                  </Box>
                ),
              )}
            </Box>
            <Button onClick={() => change(history[0])}>
              Reset to saved design
            </Button>
          </Stack>
        </Paper>
        <Box sx={{ minWidth: 0 }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              flexWrap: "wrap",
              mb: 1,
            }}
          >
            {(["Home", "Post", "About"] as const).map((p) => (
              <Button
                size="small"
                key={p}
                variant={page === p ? "contained" : "text"}
                onClick={() => setPage(p)}
              >
                {p}
              </Button>
            ))}
            <TextField
              select
              size="small"
              label="Viewport"
              value={width}
              onChange={(e) => setWidth(e.target.value)}
            >
              {["Desktop", "Tablet", "Mobile"].map((w) => (
                <MenuItem key={w} value={w}>
                  {w}
                </MenuItem>
              ))}
            </TextField>
            <Button onClick={() => setLang(lang === "en" ? "hi" : "en")}>
              {lang === "en" ? "हिन्दी" : "English"}
            </Button>
          </Box>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              mb: 1,
            }}
          >
            <label>
              <Checkbox
                checked={includeDrafts}
                onChange={(e) => {
                  setIncludeDrafts(e.target.checked);
                  setSample("");
                }}
              />
              Preview drafts
            </label>
            {page === "Post" && posts.length > 0 && (
              <TextField
                select
                size="small"
                label="Article"
                value={sample || posts[0].post.id}
                onChange={(e) => setSample(e.target.value)}
              >
                {posts.map((p) => (
                  <MenuItem key={p.post.id} value={p.post.id}>
                    {p.translation.title}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Box>
          {source.isLoading ? (
            <LinearProgress />
          ) : source.error ? (
            <Alert severity="error">{source.error.message}</Alert>
          ) : (
            <Typography variant="caption">
              {posts.length} posts in preview · Empty sections are hidden ·
              Changes stay private until applied
            </Typography>
          )}
          <Box
            sx={{
              background: "#e9e4df",
              borderRadius: 2,
              p: 1,
              overflow: "auto",
              height: "65vh",
            }}
          >
            <Box
              inert
              data-testid="preview"
              sx={{
                width:
                  width === "Mobile" ? 375 : width === "Tablet" ? 768 : 1040,
                mx: "auto",
                zoom: width === "Desktop" ? 0.72 : 1,
              }}
            >
              <Publication
                preview
                page={page}
                design={design}
                blog={blog}
                edition={edition}
                posts={
                  page === "Post" && sample
                    ? posts.filter((p) => p.post.id === sample)
                    : posts
                }
              />
            </Box>
          </Box>
        </Box>
      </Box>
    </Stack>
  );
}
