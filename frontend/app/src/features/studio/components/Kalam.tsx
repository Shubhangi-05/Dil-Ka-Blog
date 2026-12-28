import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import type { Editor } from "@tiptap/react";
import { api } from "../../../app/api";

export default function Kalam({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState("Improve");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    text: string;
    from: number;
    to: number;
    version: Editor["state"]["doc"];
    action: string;
  }>();
  const status = useQuery({
    queryKey: ["ai"],
    queryFn: () => api<{ enabled: boolean }>("/ai/status"),
    enabled: open,
  });
  async function suggest() {
    const {
      selection: { from, to },
      doc,
    } = editor.state;
    const text = doc.textBetween(from, to, "\n");
    setError("");
    setResult(undefined);
    if (!text.trim() || text.length > 6000) {
      setError("Select up to 6,000 characters in the editor first.");
      return;
    }
    setBusy(true);
    try {
      const response = await api<{ text: string }>("/ai/suggest", "POST", {
        action,
        text,
      });
      setResult({ ...response, from, to, version: doc, action });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function accept() {
    if (!result) return;
    if (!result.version.eq(editor.state.doc)) {
      setError("Your text changed. Select it again for a fresh suggestion.");
      return;
    }
    const { from, to, text } = result;
    const start = result.action === "Continue" ? to : from;
    const nodes = text
      .split("\n")
      .flatMap((line, i) => [
        ...(i ? [{ type: "hardBreak" }] : []),
        ...(line ? [{ type: "text", text: line }] : []),
      ]);
    editor.chain().focus().insertContentAt({ from: start, to }, nodes).run();
    setResult(undefined);
  }
  return (
    <Box sx={{ p: 1 }}>
      <Button onClick={() => setOpen(!open)}>✦ Kalam AI</Button>
      {open &&
        (status.data?.enabled ? (
          <Box sx={{ display: "grid", gap: 1, p: 1 }}>
            <Typography variant="body2">
              Select text first. Only the selected passage will be sent to the
              configured AI provider when you request a suggestion.
            </Typography>
            <TextField
              select
              size="small"
              label="Writing task"
              value={action}
              onChange={(e) => setAction(e.target.value)}
            >
              {[
                "Improve",
                "Shorten",
                "Continue",
                "Suggest titles",
                "Excerpt",
                "Poetry feedback",
                "Hindi",
                "English",
                "Devanagari",
              ].map((a) => (
                <MenuItem key={a} value={a}>
                  {a}
                </MenuItem>
              ))}
            </TextField>
            <Button variant="outlined" disabled={busy} onClick={suggest}>
              {busy ? "Working…" : "Get suggestion"}
            </Button>
            {error && <Alert severity="error">{error}</Alert>}
            {result && (
              <Box>
                <Typography sx={{ whiteSpace: "pre-wrap" }}>
                  {result.text}
                </Typography>
                {!["Suggest titles", "Poetry feedback", "Excerpt"].includes(
                  result.action,
                ) && (
                  <Button onClick={accept}>
                    {result.action === "Continue"
                      ? "Insert after selection"
                      : "Replace selection"}
                  </Button>
                )}
                <Button onClick={() => setResult(undefined)}>Dismiss</Button>
              </Box>
            )}
          </Box>
        ) : (
          <Typography variant="body2">
            {status.isPending
              ? "Checking availability…"
              : "AI is offline. Configure AI_URL and AI_MODEL on the server to enable it."}
          </Typography>
        ))}
    </Box>
  );
}
