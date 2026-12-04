import type { HanoiMode, HanoiTreeNode, Move, TopicName, TopicResult } from "./types";

export const API_URL: string = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "http://localhost:8000";

/** Static builds (e.g. GitHub Pages) set VITE_API_URL to "" and solve everything in the browser. */
export const OFFLINE = API_URL === "";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}, timeoutMs = 30000): Promise<T> {
  if (OFFLINE) throw new ApiError("No backend in this build.", 0);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
    });
    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const body = (await res.json()) as { detail?: unknown };
        if (typeof body.detail === "string") detail = body.detail;
        else if (Array.isArray(body.detail)) detail = "Invalid request.";
      } catch {
        /* non-JSON error body */
      }
      throw new ApiError(detail, res.status);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if ((err as Error).name === "AbortError") throw new ApiError("The server took too long to answer.", 504);
    throw new ApiError(`Can't reach the RecurLab API at ${API_URL}. Is the backend running?`, 0);
  } finally {
    window.clearTimeout(timer);
  }
}

export function fetchTopic(topic: TopicName, n: number): Promise<TopicResult> {
  return request<TopicResult>(`/solve/${topic}?n=${n}`, {}, 8000);
}

export interface HanoiApiResponse {
  n: number;
  pegs: number;
  mode: HanoiMode;
  total: number;
  minimum: number;
  optimal_k: number[];
  moves: Move[];
  tree: HanoiTreeNode | null;
  recurrence_latex: string;
}

export function fetchHanoi(n: number, pegs: number, mode: HanoiMode, treeDepth: number): Promise<HanoiApiResponse> {
  const q = new URLSearchParams({ n: String(n), pegs: String(pegs), mode, tree_depth: String(treeDepth) });
  return request<HanoiApiResponse>(`/hanoi/moves?${q}`, {}, 8000);
}
