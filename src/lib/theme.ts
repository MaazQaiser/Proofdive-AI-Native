/**
 * The reader's theme. Dark is everyone's default, whatever the OS says: light
 * is only ever an explicit choice (the toggle), and once made it is
 * remembered. The client's call (2026-12-08, reversing the light default of
 * 2026-12-02): the product, sign-in and sign-up included, always opens dark.
 */
export type ThemePreference = "light" | "dark";

/** What is actually painted right now. */
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "proofdive.theme.v1";

export type ThemeSnapshot = {
  preference: ThemePreference;
  resolved: ResolvedTheme;
};

/**
 * Applied to <html>. The class drives our tokens; `color-scheme` drives the
 * things CSS cannot reach — native scrollbars, form controls, and the
 * browser's own canvas — which is what stops a dark page from showing a
 * white scrollbar gutter. `data-theme` is there for anything that needs to
 * read the theme without matching on a class name.
 */
export function applyTheme(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
  root.dataset.theme = resolved;
}

function readPreference(): ThemePreference {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

/* ------------------------------------------------------------------------
   A tiny external store rather than provider state.

   Theme lives outside React (localStorage, possibly written by another
   tab), so `useSyncExternalStore` is the honest way to read it: no
   read-then-setState effect, and no hydration mismatch, because React
   renders the server snapshot first and swaps to the client's on commit.
   ------------------------------------------------------------------------ */

const SERVER_SNAPSHOT: ThemeSnapshot = {
  preference: "dark",
  resolved: "dark",
};

/** Cached so `getSnapshot` is referentially stable between changes — React
 * re-renders forever if it is not. */
let snapshot: ThemeSnapshot | null = null;
const listeners = new Set<() => void>();

function computeSnapshot(): ThemeSnapshot {
  const preference = readPreference();
  // With no OS fallback, what is painted is exactly what was chosen.
  return { preference, resolved: preference };
}

function refresh() {
  const next = computeSnapshot();
  if (
    snapshot &&
    snapshot.preference === next.preference &&
    snapshot.resolved === next.resolved
  ) {
    return;
  }
  snapshot = next;
  listeners.forEach((l) => l());
}

export function getThemeSnapshot(): ThemeSnapshot {
  if (!snapshot) snapshot = computeSnapshot();
  return snapshot;
}

export function getServerThemeSnapshot(): ThemeSnapshot {
  return SERVER_SNAPSHOT;
}

export function subscribeTheme(onChange: () => void) {
  listeners.add(onChange);
  if (listeners.size === 1) {
    // A choice made in another tab applies here too. The OS is not
    // listened to: it never decides the theme.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== THEME_STORAGE_KEY) return;
      refresh();
      applyTheme(getThemeSnapshot().resolved);
    };
    window.addEventListener("storage", onStorage);
    teardown = () => {
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0) {
      teardown?.();
      teardown = null;
    }
  };
}

let teardown: (() => void) | null = null;

let switchTimer: ReturnType<typeof setTimeout> | null = null;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setThemePreference(next: ThemePreference) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    /* private mode — the choice just will not persist */
  }

  refresh();
  const resolved = getThemeSnapshot().resolved;
  const root = document.documentElement;

  // Nothing visible changes (the choice is what is already painted) — just
  // keep the attributes honest, no animation to run.
  if (root.classList.contains("dark") === (resolved === "dark")) {
    applyTheme(resolved);
    return;
  }

  if (prefersReducedMotion()) {
    applyTheme(resolved);
    return;
  }

  // Preferred: the View Transitions API. The browser snapshots the page,
  // we flip the theme, and it crossfades the before and after as ONE
  // composited layer. That is what makes the switch feel smooth — gradients,
  // photos, the WebGL orb, shadows and text all move together — where the
  // per-element fallback below can only animate the properties CSS knows how
  // to interpolate and leaves the rest to snap a beat early. Timing lives in
  // `html.theme-crossfade::view-transition-*` in globals.css.
  if (typeof document.startViewTransition === "function") {
    root.classList.add("theme-crossfade");
    const done = () => root.classList.remove("theme-crossfade");
    const transition = document.startViewTransition(() => applyTheme(resolved));

    /* A view transition hands back THREE promises, and the browser rejects
       them whenever it decides to SKIP the fade: a second toggle before the
       first settles, a navigation mid-fade, a dev Fast Refresh reload, a tab
       that goes hidden. Only `finished` was being handled, so every skip
       surfaced as an unhandled AbortError / InvalidStateError — in production
       a console error, and in dev a full red error overlay thrown over the
       app for something the user did nothing wrong to cause.
   
       Being skipped is not a failure. The update callback still runs when a
       transition is skipped, so the theme still flips; what is lost is the
       crossfade, which is the one part of this that was always optional. So
       these are swallowed rather than reported. `finished` keeps BOTH handlers
       because the class has to come off either way. */
    transition.ready.catch(() => {});
    transition.updateCallbackDone.catch(() => {});
    transition.finished.then(done, done);
    return;
  }

  // Fallback (no View Transitions): arm the one-off per-property crossfade
  // (see `html.theme-switching` in globals.css) BEFORE flipping the class,
  // and disarm it once the fade is done, so the transition never lingers on
  // ordinary hover/focus.
  root.classList.add("theme-switching");
  if (switchTimer) clearTimeout(switchTimer);
  switchTimer = setTimeout(() => {
    root.classList.remove("theme-switching");
    switchTimer = null;
  }, 320);
  applyTheme(resolved);
}

/**
 * Runs before first paint, inlined into the document head. Stringified
 * rather than imported so it stays one blocking statement with no module
 * graph. Mirrors `applyTheme` + `readPreference` above — a second, drifting
 * implementation here is exactly how themes end up flashing.
 */
export const THEME_BOOTSTRAP = `(function(){var d=true;try{d=localStorage.getItem("${THEME_STORAGE_KEY}")!=="light";}catch(e){}var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";r.dataset.theme=d?"dark":"light";})();`;
