import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
  LinearProgress,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import type { Editor } from "@tiptap/react";
import { api } from "../../../app/api";

export type MetadataActions = {
  onTitle?: (title: string) => void;
  onExcerpt?: (excerpt: string) => void;
};
type Suggestion = {
  from: number;
  to: number;
  original: string;
  text: string;
  version: Editor["state"]["doc"];
  action: string;
};
const actions = [
  "Improve",
  "Grammar",
  "Shorten",
  "Expand",
  "Rewrite",
  "Continue",
  "Suggest titles",
  "Excerpt",
  "Outline",
  "Feedback",
  "Poetry feedback",
  "Hindi",
  "English",
  "Devanagari",
];
export default function Kalam({
  editor,
  onTitle,
  onExcerpt,
}: MetadataActions & { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState("Improve");
  const [tone, setTone] = useState("Original");
  const [scope, setScope] = useState("Selection or paragraph");
  const [guidance, setGuidance] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Suggestion>();
  const status = useQuery({
    queryKey: ["ai"],
    queryFn: () =>
      api<{ enabled: boolean; local: boolean; model: string }>("/ai/status"),
    enabled: open,
    refetchInterval: (q) =>
      q.state.data?.local && !q.state.data.enabled ? 4000 : false,
  });
  async function suggest() {
    const { selection, doc } = editor.state;
    const full = scope === "Whole draft";
    const from = full
      ? 0
      : selection.empty
        ? selection.$from.start()
        : selection.from;
    const to = full
      ? doc.content.size
      : selection.empty
        ? selection.$from.end()
        : selection.to;
    const original = doc.textBetween(from, to, "\n", "\n");
    setError("");
    setResult(undefined);
    if (!original.trim() || original.length > 6000) {
      setError("Choose a passage between 1 and 6,000 characters.");
      return;
    }
    setBusy(true);
    try {
      const response = await api<{ text: string }>("/ai/suggest", "POST", {
        action,
        tone,
        guidance,
        text: original,
      });
      setResult({ ...response, from, to, version: doc, original, action });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function accept() {
    if (!result) return;
    if (!result.version.eq(editor.state.doc)) {
      setError(
        "Your draft changed. Request a new suggestion before replacing text.",
      );
      return;
    }
    const { from, to, text } = result;
    const append = result.action === "Continue";
    const start = append ? to : from;
    const nodes = text
      .split("\n")
      .flatMap((line, i) => [
        ...(i ? [{ type: "hardBreak" }] : []),
        ...(line ? [{ type: "text", text: line }] : []),
      ]);
    const success = editor
      .chain()
      .focus()
      .insertContentAt(
        { from: start, to },
        append ? [{ type: "text", text: " " }, ...nodes] : nodes,
      )
      .run();
    if (!success) {
      setError("Cannot apply this edit here. Copy the suggestion instead.");
      return;
    }
    setResult(undefined);
    setError("");
  }
  const meta =
    result &&
    [
      "Suggest titles",
      "Poetry feedback",
      "Feedback",
      "Excerpt",
      "Outline",
    ].includes(result.action);
  return (
    <Box sx={{ p: 1, background: open ? "#fffaf3" : "transparent" }}>
      <Button aria-expanded={open} onClick={() => setOpen(!open)}>
        ✦ Kalam AI
      </Button>
      {open &&
        (status.data?.enabled ? (
          <Stack spacing={1.5} sx={{ p: 1 }}>
            <Typography variant="caption">
              {status.data.local ? "Local model · " : "Provider · "}
              {status.data.model} ·{" "}
              {scope === "Whole draft"
                ? "The draft"
                : "Your selection or the current paragraph"}{" "}
              and instructions will be sent when you ask.
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))",
                gap: 1,
              }}
            >
              {[
                {
                  label: "Writing task",
                  value: action,
                  options: actions,
                  set: setAction,
                },
                {
                  label: "Tone",
                  value: tone,
                  options: [
                    "Original",
                    "Simple",
                    "Professional",
                    "Conversational",
                    "Poetic",
                  ],
                  set: setTone,
                },
                {
                  label: "Source",
                  value: scope,
                  options: ["Selection or paragraph", "Whole draft"],
                  set: setScope,
                },
              ].map(({ label, value, options, set }) => (
                <TextField
                  key={label}
                  select
                  disabled={busy}
                  size="small"
                  label={label}
                  value={value}
                  onChange={(e) => {
                    set(e.target.value);
                    setResult(undefined);
                  }}
                >
                  {options.map((v) => (
                    <MenuItem key={v} value={v}>
                      {v}
                    </MenuItem>
                  ))}
                </TextField>
              ))}
            </Box>
            <TextField
              label="Optional instructions"
              size="small"
              value={guidance}
              disabled={busy}
              onChange={(e) => setGuidance(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 400 } }}
            />
            <Button variant="outlined" disabled={busy} onClick={suggest}>
              {busy ? "Writing…" : result ? "Regenerate" : "Get suggestion"}
            </Button>
            {busy && <LinearProgress />}
            {error && <Alert severity="error">{error}</Alert>}
            {result && (
              <Box aria-live="polite">
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                    gap: 1,
                  }}
                >
                  {[
                    ["Original", result.original],
                    ["Suggestion", result.text],
                  ].map(([title, content]) => (
                    <Box
                      key={title}
                      sx={{
                        p: 1.5,
                        bgcolor: title === "Original" ? "white" : "#eef6ef",
                        maxHeight: 260,
                        overflow: "auto",
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                      }}
                    >
                      <Typography variant="overline">{title}</Typography>
                      <div data-testid={"kalam-" + title}>{content}</div>
                    </Box>
                  ))}
                </Box>
                {!meta && (
                  <>
                    <Typography variant="caption" sx={{ display: "block" }}>
                      Applying plain text may replace formatting. Use Undo to
                      restore.
                    </Typography>
                    <Button onClick={accept}>
                      {result.action === "Continue"
                        ? "Insert continuation"
                        : "Apply suggestion"}
                    </Button>
                  </>
                )}
                {result.action === "Suggest titles" &&
                  onTitle &&
                  result.text
                    .split("\n")
                    .filter(Boolean)
                    .slice(0, 3)
                    .map((s, i) => (
                      <Button
                        key={i}
                        onClick={() => {
                          onTitle(s.replace(/^[-*\d. )]+/, ""));
                          setResult(undefined);
                        }}
                      >
                        Use title {i + 1}
                      </Button>
                    ))}
                {result.action === "Excerpt" && onExcerpt && (
                  <Button
                    onClick={() => {
                      onExcerpt(result.text);
                      setResult(undefined);
                    }}
                  >
                    Use excerpt
                  </Button>
                )}
                <Button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(result.text);
                    } catch {
                      setError("Select the suggestion and copy it manually.");
                    }
                  }}
                >
                  Copy
                </Button>
                <Button
                  onClick={() => {
                    setResult(undefined);
                    setError("");
                  }}
                >
                  Dismiss
                </Button>
              </Box>
            )}
          </Stack>
        ) : (
          <Typography variant="body2">
            {status.isPending || status.data?.local
              ? "Waiting for the local model…"
              : "AI unavailable. Configure a model on the server."}
          </Typography>
        ))}
    </Box>
  );
}
