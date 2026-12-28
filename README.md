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

## Optional AI assistance

Set `AI_URL` to a full chat completions endpoint and `AI_MODEL` to a model served there. Set `AI_KEY` if the server requires a bearer token. Restart FastAPI. The service expects a chat completions JSON response with `choices[0].message.content`.

- In the editor, select text and open **Kalam AI**. Request suggestions, an excerpt, poetry feedback, translation or transliteration. Review edits before inserting them.
- In **Template**, describe the blog. A model selects a layout, palette, font and spacing from supported options. The API validates the design before the author applies it.
- The provider receives the selected passage or design brief on request. Leave AI disabled for private writing or use an appropriate local provider. The built-in limit is ten requests per minute per user per process.

## Verification

From `backend`, run `venv/Scripts/python.exe -m unittest -v test_publishing`. From `frontend/app`, run

```powershell
npm run lint
npm run build
npx playwright install chromium
npx playwright test
```

To use an installed Chrome browser instead, set `$env:BROWSER_CHANNEL="chrome"` before running Playwright. Browser tests use the production build, temporary SQLite storage and local ports 5179 and 8019. AI contract tests simulate provider replies.

## Deployment notes

Serve `frontend/app/dist` with SPA routing and proxy `/api` to FastAPI over the same origin. Run migrations before starting the API. Use HTTPS, persistent storage for uploads and a database backup policy. Images are public by link even when a post is private. Add deployment-level upload limits, account abuse controls and shared AI quotas before opening registration broadly.

Session tokens live in session storage. A recovery copy stays on the same device until saved or discarded. Old browser-only blogs are not automatically imported into accounts.
