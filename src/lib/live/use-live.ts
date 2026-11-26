"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/config";
import { AppsScriptBackend, type LiveBackend } from "./backend";
import { DemoBackend } from "./demo";
import { type LiveMode, liveMode } from "./mode";
import type { LiveState } from "./state";

const VOTER_KEY = "setlist-voter";
const MY_VOTES_KEY = "setlist-my-votes";
const DEMO_KEY = "setlist-demo";

function readStorage(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeStorage(
  storage: Storage | undefined,
  key: string,
  value: string,
) {
  try {
    storage?.setItem(key, value);
  } catch {
    // Storage refused (private browsing): the session still works.
  }
}

/**
 * A random id per phone, so a vote can be withdrawn and not cast twice.
 * `crypto.randomUUID` only exists over HTTPS, and the site is also opened
 * over plain HTTP on the local network while testing.
 */
function voterId(): string {
  let id = readStorage(globalThis.localStorage, VOTER_KEY);
  if (!id) {
    id =
      globalThis.crypto?.randomUUID?.() ??
      `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    writeStorage(globalThis.localStorage, VOTER_KEY, id);
  }
  return id;
}

function readMyVotes(session: string): Set<string> {
  try {
    const raw = readStorage(globalThis.localStorage, MY_VOTES_KEY);
    const stored = raw
      ? (JSON.parse(raw) as { session: string; ids: string[] })
      : null;
    return new Set(stored?.session === session ? stored.ids : []);
  } catch {
    return new Set();
  }
}

/** Picks the backend once, in the browser: the choice depends on the URL. */
export function useBackend(): { mode: LiveMode; backend: LiveBackend | null } {
  const [picked, setPicked] = useState<{
    mode: LiveMode;
    backend: LiveBackend | null;
  }>({ mode: "off", backend: null });

  useEffect(() => {
    const mode = liveMode(
      site.live.endpoint,
      window.location,
      readStorage(globalThis.sessionStorage, DEMO_KEY) === "1",
    );
    // Remember an explicit ?demo across pages of the same visit.
    if (new URLSearchParams(window.location.search).has("demo")) {
      writeStorage(
        globalThis.sessionStorage,
        DEMO_KEY,
        mode === "demo" ? "1" : "0",
      );
    }
    setPicked({
      mode,
      backend:
        mode === "apps-script"
          ? new AppsScriptBackend(site.live.endpoint)
          : mode === "demo"
            ? new DemoBackend()
            : null,
    });
  }, []);

  return picked;
}

/**
 * Keeps `fetchState` fresh: on a timer while the page is on screen, at once
 * when it comes back, and on every change another tab announces. A phone in a
 * pocket costs the backend nothing.
 */
export function usePolling<T>(
  backend: LiveBackend | null,
  fetchState: () => Promise<T>,
  onState: (state: T) => void,
  seconds: number,
): { offline: boolean; refresh: () => void; bump: () => number } {
  const [offline, setOffline] = useState(false);
  // A poll that started before a change finished would undo it on screen.
  const generation = useRef(0);
  const fetchRef = useRef(fetchState);
  const onStateRef = useRef(onState);
  fetchRef.current = fetchState;
  onStateRef.current = onState;

  const refresh = useCallback(async () => {
    if (document.hidden) return;
    const started = generation.current;
    try {
      const state = await fetchRef.current();
      if (generation.current !== started) return;
      onStateRef.current(state);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, []);

  useEffect(() => {
    if (!backend) return;
    refresh();
    const timer = setInterval(refresh, seconds * 1000);
    const onVisible = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    const unsubscribe = backend.subscribe?.(refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      unsubscribe?.();
    };
  }, [backend, refresh, seconds]);

  const bump = useCallback(() => ++generation.current, []);
  return { offline, refresh, bump };
}

export type Live = {
  mode: LiveMode;
  state: LiveState | null;
  offline: boolean;
  myVotes: Set<string>;
  vote: (songId: string) => void;
  suggest: (text: string) => Promise<void>;
};

/** The audience's side: the state of the room, and their own votes in it. */
export function useLive(): Live {
  const { mode, backend } = useBackend();
  const [state, setState] = useState<LiveState | null>(null);
  const [myVotes, setMyVotes] = useState<Set<string>>(new Set());

  const onState = useCallback((next: LiveState) => {
    setState(next);
    setMyVotes(readMyVotes(next.session));
  }, []);
  const fetchState = useCallback(
    () => backend?.state() ?? Promise.reject(new Error("no backend")),
    [backend],
  );
  const { offline, bump } = usePolling(
    backend,
    fetchState,
    onState,
    site.live.pollSeconds,
  );

  const vote = useCallback(
    (songId: string) => {
      if (!backend || !state) return;
      const on = !myVotes.has(songId);
      const ids = new Set(myVotes);
      if (on) ids.add(songId);
      else ids.delete(songId);
      writeStorage(
        globalThis.localStorage,
        MY_VOTES_KEY,
        JSON.stringify({ session: state.session, ids: [...ids] }),
      );
      setMyVotes(ids);
      // Counted on screen at once; the backend's answer then replaces it.
      setState({
        ...state,
        votes: {
          ...state.votes,
          [songId]: Math.max(0, (state.votes[songId] ?? 0) + (on ? 1 : -1)),
        },
      });
      bump();
      backend
        .vote(songId, voterId(), on)
        .then((next) => {
          bump();
          setState(next);
        })
        .catch(() => {});
    },
    [backend, state, myVotes, bump],
  );

  const suggest = useCallback(
    async (text: string) => {
      if (!backend) throw new Error("no backend");
      await backend.suggest(text, voterId());
    },
    [backend],
  );

  return { mode, state, offline, myVotes, vote, suggest };
}
