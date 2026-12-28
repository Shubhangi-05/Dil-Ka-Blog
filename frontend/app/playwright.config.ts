import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "publishing.spec.ts",
  timeout: process.env.LIVE_AI ? 600000 : 240000,
  workers: 1,
  expect: { timeout: 20000 },
  use: {
    baseURL: "http://127.0.0.1:5179",
    channel: process.env.BROWSER_CHANNEL || undefined,
  },
  webServer: [
    {
      cwd: "../../backend",
      command:
        process.platform === "win32"
          ? "venv\\Scripts\\python.exe -m uvicorn e2e_server:app --port 8019"
          : "venv/bin/python -m uvicorn e2e_server:app --port 8019",
      url: "http://127.0.0.1:8019/health",
      timeout: 120000,
    },
    {
      command: "npm run preview -- --host 127.0.0.1 --port 5179 --strictPort",
      env: { API_TARGET: "http://127.0.0.1:8019" },
      url: "http://127.0.0.1:5179",
      timeout: 120000,
    },
  ],
});
