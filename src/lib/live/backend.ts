/**
 * Where the live state lives. Two implementations behind one interface:
 * the Google Apps Script web app in front of the Sheet, and a demo that
 * runs entirely in this browser while the Sheet does not exist yet.
 */
import type { LiveState } from "./state";

export type AdminView = LiveState & {
  suggestions: { text: string; at: number }[];
};

export type AdminAction =
  | { action: "play"; songId: string }
  | { action: "finish" }
  | { action: "stop" }
  | { action: "newSession" };

export interface LiveBackend {
  readonly kind: "apps-script" | "demo";
  state(): Promise<LiveState>;
  vote(songId: string, voter: string, on: boolean): Promise<LiveState>;
  suggest(text: string, voter: string): Promise<void>;
  /** Rejects with `WrongPinError` when the PIN is not the right one. */
  admin(pin: string, action?: AdminAction): Promise<AdminView>;
  /** Called when another tab changed the state (demo only). */
  subscribe?(listener: () => void): () => void;
}

export class WrongPinError extends Error {
  constructor() {
    super("Code incorrect");
  }
}

/** The web app's answer: `{ ok: true, ...data }` or `{ ok: false, error }`. */
type Reply<T> = ({ ok: true } & T) | { ok: false; error: string };

/**
 * The Apps Script web app. Requests are "simple" in the CORS sense — a GET,
 * or a POST of text/plain — so the browser sends no preflight, which Apps
 * Script cannot answer; the reply comes back through Google's redirect with
 * an open CORS header.
 */
export class AppsScriptBackend implements LiveBackend {
  readonly kind = "apps-script";

  constructor(private readonly endpoint: string) {}

  private async call<T>(body: Record<string, unknown>): Promise<T> {
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const reply = (await response.json()) as Reply<T>;
    if (!reply.ok) {
      if (reply.error === "pin") throw new WrongPinError();
      throw new Error(reply.error);
    }
    return reply;
  }

  async state(): Promise<LiveState> {
    const response = await fetch(`${this.endpoint}?action=state`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const reply = (await response.json()) as Reply<{ state: LiveState }>;
    if (!reply.ok) throw new Error(reply.error);
    return reply.state;
  }

  async vote(songId: string, voter: string, on: boolean) {
    return (
      await this.call<{ state: LiveState }>({
        action: "vote",
        songId,
        voter,
        on,
      })
    ).state;
  }

  async suggest(text: string, voter: string) {
    await this.call({ action: "suggest", text, voter });
  }

  async admin(pin: string, action?: AdminAction) {
    return (
      await this.call<{ view: AdminView }>({
        ...(action ?? { action: "adminView" }),
        pin,
      })
    ).view;
  }
}
