// All API configuration lives here. Use apiFetch everywhere — never hardcode BASE_URL elsewhere.
const BASE_URL = "http://localhost:8000"; // change to production URL later

export const getHeaders = (): Record<string, string> => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

export const apiFetch = async <T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T | undefined> => {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: { ...getHeaders(), ...(options.headers as Record<string, string>) },
  });
  if (res.status === 401) {
    localStorage.removeItem("token");
    if (window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
    return;
  }
  // Try JSON; fall back to undefined on empty body
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as T;
  } catch {
    return undefined;
  }
};

export { BASE_URL };
export default BASE_URL;
