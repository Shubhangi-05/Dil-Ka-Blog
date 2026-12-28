import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Alert,
  Button,
  Box,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { api, client } from "../../../app/api";
export default function Auth({ register = false }: { register?: boolean }) {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const email = String(fields.get("email")).trim(),
      password = String(fields.get("password"));
    setBusy(true);
    setError("");
    try {
      const result = await api<{ accessToken: string }>(
        register ? "/auth/register" : "/auth/login",
        "POST",
        register
          ? { name: String(fields.get("name")).trim(), email, password }
          : new URLSearchParams({ username: email, password }),
      );
      client.clear();
      sessionStorage.setItem("dkb-token", result.accessToken);
      navigate("/studio", { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        p: 2,
        background:
          "radial-gradient(ellipse at top left, #f4d7ba, transparent 64%), #fcf9f5",
      }}
    >
      <Paper
        key={String(register)}
        component="form"
        onSubmit={submit}
        variant="outlined"
        sx={{
          display: "grid",
          gap: 2.5,
          width: "100%",
          maxWidth: 440,
          p: { xs: 3, sm: 5 },
          borderRadius: 3,
        }}
      >
        <Typography color="primary" sx={{ fontWeight: 700 }}>
          ♥ &nbsp; Dil Ka Blog
        </Typography>
        <Typography variant="h4" component="h1" sx={{ fontFamily: "Georgia" }}>
          {register ? "Create your account" : "Welcome back"}
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        {register && (
          <TextField label="Name" name="name" required autoComplete="name" />
        )}
        <TextField
          label="Email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          required
          helperText={register ? "At least 8 characters" : ""}
          autoComplete={register ? "new-password" : "current-password"}
        />
        <Button type="submit" variant="contained" size="large" disabled={busy}>
          {register ? "Create account" : "Sign in"}
        </Button>
        <Button
          component={Link}
          onClick={() => setError("")}
          to={register ? "/login" : "/register"}
        >
          {register ? "Sign in instead" : "Create an account"}
        </Button>
      </Paper>
    </Box>
  );
}
