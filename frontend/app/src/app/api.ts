import { QueryClient } from "@tanstack/react-query";
export class ApiError extends Error {
  constructor(message: string, readonlyStatus: number) {
    super(message);
    this.status = readonlyStatus;
  }
  status: number;
}
export const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});
export function signOut() {
  sessionStorage.removeItem("dkb-token");
  client.clear();
  location.replace("/login");
}
function camelize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(camelize);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()),
        camelize(v),
      ]),
    );
  return value;
}
export async function api<T = void>(
  path: string,
  method = "GET",
  payload?: unknown,
): Promise<T> {
  const headers = new Headers();
  const token = sessionStorage.getItem("dkb-token");
  const privateRoute =
    !path.startsWith("/public/") &&
    !["/auth/login", "/auth/register"].includes(path);
  if (privateRoute && token) headers.set("Authorization", "Bearer " + token);
  const form =
    payload instanceof URLSearchParams || payload instanceof FormData;
  if (payload && !form) headers.set("Content-Type", "application/json");
  const response = await fetch("/api/v1" + path, {
    method,
    headers,
    body: form ? payload : JSON.stringify(payload),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    if (response.status === 401 && privateRoute) signOut();
    const detail = data?.detail;
    throw new ApiError(
      Array.isArray(detail)
        ? detail.map((x) => x.loc.at(-1) + " — " + x.msg).join(". ")
        : detail || "Cannot reach the publishing service. Please try again.",
      response.status,
    );
  }
  return camelize(data) as T;
}
export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-/, "");
}
export type Page<T> = { items: T[]; nextCursor: string | null };
