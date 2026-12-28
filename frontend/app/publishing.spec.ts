import { test, expect } from "@playwright/test";
test("draft, publish, translate, sign back in and withdraw", async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(page.url(), e.stack);
  });
  const click = (name: string) =>
    page.getByText(name, { exact: true }).last().click({ timeout: 25000 });
  const fill = (label: string, value: string) =>
    page.getByLabel(label).first().fill(value, { timeout: 25000 });
  async function credentials() {
    await fill("Email", "writer@example.com");
    await fill("Password", "a browser test password");
  }
  await page.goto("/studio");
  await click("Create an account");
  await fill("Name", "Test Writer");
  await credentials();
  await click("Create account");
  await click("Create blog");
  await fill("Blog Name", "Garden Notes");
  await page.getByRole("button", { name: "Create Blog", exact: true }).click();
  await page.getByRole("link", { name: "template", exact: true }).click();
  await page.getByRole("combobox", { name: "palette" }).click();
  await page.getByRole("option", { name: "forest" }).click();
  await page.getByRole("button", { name: "Move posts up" }).click();
  await expect(page.locator("[data-section]").first()).toHaveAttribute(
    "data-section",
    "intro",
  );
  await page.getByRole("combobox", { name: "Viewport" }).click();
  await page.getByRole("option", { name: "Mobile" }).click();
  await expect(page.getByTestId("preview")).toHaveCSS("width", "375px");
  await expect(page.getByTestId("publication")).toContainText("Garden Notes");
  await click("Apply Template");
  await click("New post");
  await fill("Post Title", "Morning rain");
  await page.locator(".tiptap").fill("The first drops fell at dawn.");
  await fill("Tags", "weather, nature");
  await expect(
    page.getByText("Recovery copy saved on this device"),
  ).toBeVisible();
  await page.reload();
  await click("Restore");
  await expect(page.locator(".tiptap")).toContainText(
    "The first drops fell at dawn.",
  );
  await click("Save Draft");
  await expect(page.getByText("Morning rain")).toBeVisible();
  const reader = await browser.newPage();
  await reader.goto("http://127.0.0.1:5179/blog/garden-notes");
  await expect(reader.getByText("Page not found")).toBeVisible();
  await click("Publish blog");
  await expect(page.getByText("View blog")).toBeVisible();
  await reader.reload();
  await expect(reader.getByText("Garden Notes").first()).toBeVisible();
  await expect(reader.locator("main").first()).toHaveCSS(
    "background-color",
    "rgb(238, 246, 233)",
  );
  await expect(reader.getByText("Morning rain")).toHaveCount(0);
  await click("Edit");
  await page.getByRole("combobox").first().click();
  await page.getByRole("option", { name: "Published" }).click();
  await click("Update & Publish");
  await click("Edit");
  await click("Revision history");
  await expect(page.getByText(/Select a revision/)).toBeVisible();
  await page.getByRole("link", { name: "Back to Posts" }).click();
  await click("Translate");
  await fill("Title", "सुबह");
  await page.locator(".tiptap").fill("बारिश");
  await click("Save translation");
  await click("Publish translation");
  await expect(page.getByText("Unpublish translation")).toBeVisible();
  await reader.reload();
  await expect(reader.getByText("Morning rain").first()).toBeVisible();
  await reader
    .locator('a[href="/blog/garden-notes/posts/morning-rain"]')
    .first()
    .click({ timeout: 20000 });
  await expect(reader.getByText("The first drops fell at dawn.")).toBeVisible();
  await reader.getByRole("button", { name: "हि" }).click();
  await expect(reader.getByText("बारिश")).toBeVisible();
  await click("Sign out");
  await credentials();
  await click("Sign in");
  await click("Manage");
  await click("Unpublish blog");
  await expect(page.getByText("Publish blog", { exact: true })).toBeVisible();
  await reader.reload();
  await expect(reader.getByText("Page not found")).toBeVisible();
  await reader.close();
  expect(errors).toEqual([]);
});

test("live Qwen designer and editorial review", async ({ page }) => {
  test.skip(process.env.LIVE_AI !== "true", "Requires local model weights");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const link = (name: string) => page.getByRole("link", { name, exact: true });
  const choose = async (name: string, value: string) => {
    await page.getByRole("combobox", { name }).click();
    await page.getByRole("option", { name: value, exact: true }).click();
  };
  await page.goto("/register");
  await page.getByLabel("Name").fill("Local Author");
  await page.getByLabel("Email").fill("localauthor@example.com");
  await page.getByLabel("Password").fill("a test-only password");
  await button("Create account").click();
  await link("Create blog").click();
  await page.getByLabel("Blog Name").fill("River Letters");
  await button("Create Blog").click();
  await link("template").click();
  await page
    .getByLabel("Design brief")
    .fill("Midnight poetry journal, centered hero, rounded cards in a grid.");
  const response = () =>
    page.waitForResponse((r) => r.url().endsWith("/ai/suggest"), {
      timeout: 270000,
    });
  const generated = response();
  await button("Generate design").click({ timeout: 120000 });
  const design = await generated;
  expect(design.status()).toBe(200);
  const settings = await design.json();
  await expect(page.getByRole("combobox", { name: "palette" })).toContainText(
    settings.palette,
  );
  await button("Undo").click();
  await button("Redo").click();
  await choose("Viewport", "Tablet");
  await expect(page.getByTestId("preview")).toHaveCSS("width", "768px");
  await button("Apply Template").click();
  await link("New post").click();
  await page.getByLabel("Post Title").fill("A new chapter");
  const editor = page.locator(".tiptap");
  await editor.fill("She walk to school every days.");
  await button("✦ Kalam AI").click();
  await choose("Writing task", "Grammar");
  const suggestion = response();
  await button("Get suggestion").click();
  expect((await suggestion).status()).toBe(200);
  const draft = page.getByTestId("kalam-Suggestion");
  await expect(draft).toContainText(/school/i);
  const output = await draft.innerText();
  expect(output).not.toBe("She walk to school every days.");
  await expect(editor).toContainText("She walk");
  await button("Apply suggestion").click();
  await expect(editor).toContainText(output);
  await choose("Writing task", "Hindi");
  const translation = response();
  await button("Get suggestion").click();
  const translated = await translation;
  expect(translated.status()).toBe(200);
  await expect(draft).toContainText(/[\u0900-\u097f]/);
  await button("Dismiss").click();
  await expect(editor).toContainText(output);
  await choose("Status", "Published");
  await button("Publish Post").click();
  await button("Publish blog").click();
  await link("View blog").click();
  await expect(page.getByTestId("publication")).toHaveClass(
    new RegExp(settings.template),
  );
  await page.locator('a[href$="/posts/a-new-chapter"]').first().click();
  await expect(page.getByTestId("publication")).toContainText(output);
  expect(errors).toEqual([]);
});
