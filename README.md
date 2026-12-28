# Dil Ka Blog

A bilingual publishing studio for English and Hindi writers. Create a blog, write in a rich text editor, review a translation alongside the original, and let readers switch languages without changing the article URL.

## Try the publishing flow

1. Register at `/register` and create a blog. A new blog starts private.
2. Choose Journal, Poetry or Technical. Use **Template** to adjust palette, typography and spacing.
3. Write a post, add tags and preview it. Save a draft or choose **Published**. The blog must also be published for readers to see it.
4. Use **Translate** to save a second edition. Publish the translation when it is ready. Readers see the original until then.
5. Open `/blog/<slug>` in another browser. Switch between English and Hindi, then unpublish the blog in Studio to take all its posts offline.

## Architecture

| Layer | Implementation |
| --- | --- |
| Studio and reader | React, TypeScript, Vite, Material UI, Tiptap and TanStack Query |
| API | FastAPI, Pydantic, SQLAlchemy and Alembic |
| Storage | PostgreSQL, local image files and a device-local editor recovery copy |
| Tests | Python unittest with FastAPI TestClient and Playwright with a separate reader session |

The public feed chooses a published translation before applying search and cursor pagination. List responses omit article bodies. Studio loads separately from the reader. Changes to an existing post save a snapshot in the same transaction. The editor can load the previous 20 versions of the original post without immediately publishing them.

## Local development

Use Python 3.12, Node.js 22.12+ and a PostgreSQL database. These commands use PowerShell. On macOS or Linux, use `venv/bin/python` instead of `venv/Scripts/python.exe`.

From the repository root, set up the API in one terminal.

```powershell
Set-Location backend
python -m venv venv
venv/Scripts/python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env -NoClobber
venv/Scripts/python.exe -c "import secrets; print(secrets.token_hex(32))"
```

Set `DATABASE_URL` in `backend/.env` to your database connection string and paste the generated value into `SECRET_KEY`. Keep the file private. Then run

```powershell
venv/Scripts/python.exe -m alembic upgrade head
venv/Scripts/python.exe -m uvicorn app.main:app --reload
```

Open [API documentation](http://127.0.0.1:8000/docs). From the repository root in another terminal, start the frontend.

```powershell
Set-Location frontend/app
npm ci
npm run dev
```

Open [Dil Ka Blog](http://localhost:5173). The development server forwards `/api` to `http://127.0.0.1:8000`. Set `API_TARGET` before starting Vite to change the target.

## Free local AI

On Windows x64, run `venv/Scripts/python.exe setup_local_ai.py` from `backend` with the API stopped. Set `AI_LOCAL=true` in `backend/.env` and start FastAPI normally. The installer verifies SHA-256 checksums for the [llama.cpp CPU runtime](https://github.com/ggml-org/llama.cpp/releases/tag/b13759) and [Qwen3-1.7B Q4_K_M weights](https://huggingface.co/unsloth/Qwen3-1.7B-GGUF). The download is about 1.14 GB. Both files stay outside Git in `backend/.local-ai`.

FastAPI starts a private model process on loopback with a per-run key when the first suggestion is requested. It releases the model after two idle minutes. Use one worker. The model runs on the API host, so hosting requires CPU time, memory and storage even though there is no per-request API fee. Allow time for the model to load. Local mode has no hosted fallback. The server processes one generation at a time, with a 4,096-token context window and ten requests per minute per user per API process. Use short passages, particularly in Hindi. Check generated text for factual, grammatical and translation errors before publishing.

For other hosts you can run llama.cpp separately with the same model, a loopback listener and thinking disabled. Keep `AI_LOCAL=false`, set `AI_URL` to the full local chat completions endpoint, and set `AI_MODEL` to its model alias. Set `AI_KEY` if required. The configured endpoint receives the submitted text. Leaving the URL blank with local mode off disables generation.

### Writer workflow

Open **Kalam AI** in the editor. Select text, place the cursor in a paragraph or explicitly choose the whole draft. Choose a writing task and tone, add optional instructions, and review the original beside the suggestion. Apply an edit, insert a continuation, use a suggested title or excerpt, or dismiss it. Plain text replacements may remove formatting. Undo restores the previous edit.

### Design workflow

1. In **Template**, describe a layout, for example “A midnight poetry blog with a centered heading and rounded story cards in a grid.”
2. Refine it with another prompt or adjust the controls. Drag sections into order or use the arrow buttons. Hide optional sections using the checkboxes. The posts section stays enabled.
3. Inspect Home, Post and About at desktop, tablet or mobile widths. Preview uses up to 24 of your posts and optionally includes drafts. Preview links are inactive. A blog with no posts shows only sections with content.
4. Undo or redo changes during the editing session. **Apply Template** saves the configuration and updates the reader. Previewing drafts never publishes them.

Design prompts send the brief and style settings. The model selects structured values, including the lead section. The same React renderer powers previews and public pages. Previously saved themes retain the legacy layout until a new design is applied.

## Verification

From `backend`, run `venv/Scripts/python.exe -m unittest -v test_publishing`. From `frontend/app`, run

```powershell
npm run lint
npm run build
npx playwright install chromium
npx playwright test
```

To use an installed Chrome browser instead, set `$env:BROWSER_CHANNEL="chrome"` before running Playwright. Browser tests use the production build, temporary SQLite storage and local ports 5179 and 8019. AI contract tests simulate provider replies. Set `$env:LIVE_AI="true"` before running Playwright to also exercise the local model, designer and writing assistant with real requests.

## Deployment notes

Serve `frontend/app/dist` with SPA routing and proxy `/api` to FastAPI over the same origin. Run migrations before starting the API. Use HTTPS, persistent storage for uploads and a database backup policy. Images are public by link even when a post is private. Add deployment-level upload limits, account abuse controls and shared AI quotas before opening registration broadly.

Session tokens live in session storage. A recovery copy stays on the same device until saved or discarded. Old browser-only blogs are not automatically imported into accounts.
