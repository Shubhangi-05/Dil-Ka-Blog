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
