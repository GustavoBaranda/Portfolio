"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/i18n/LocaleProvider";
import { MoonIcon, SunIcon } from "./ThemeIcons";

const emptySubscribe = () => () => {};
const themeEvent = "gusdev-theme-change";
const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeMotion(notify: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

const getReducedMotion = () => window.matchMedia(motionQuery).matches;

function applyTheme(next: string) {
  const root = document.documentElement;
  root.classList.toggle("dark", next === "dark");
  root.setAttribute("data-theme", next);
  try {
    window.localStorage.setItem("theme", next);
  } catch {
    // The visual theme remains usable when storage is unavailable.
  }
  window.dispatchEvent(new Event(themeEvent));
}

export default function ThemeToggle() {
  const { dictionary } = useI18n();
  const reducedMotion = useSyncExternalStore(subscribeMotion, getReducedMotion, () => false);
  const isServer = useSyncExternalStore(emptySubscribe, () => false, () => true);
  const skipTransition = useRef<"initial" | "sync" | null>("initial");
  const [theme, setTheme] = useState<string>(() => {
    if (typeof document !== "undefined") {
      return document.documentElement.getAttribute("data-theme") ?? "light";
    }
    return "light";
  });

  useEffect(() => {
    const syncTheme = () => {
      const next = document.documentElement.getAttribute("data-theme") ?? "light";
      setTheme((current) => {
        if (current === next) return current;
        skipTransition.current = "sync";
        return next;
      });
    };
    window.addEventListener(themeEvent, syncTheme);
    return () => window.removeEventListener(themeEvent, syncTheme);
  }, []);

  useEffect(() => {
    if (isServer) return;
    if (skipTransition.current === "initial") {
      skipTransition.current = null;
      applyTheme(theme);
      return;
    }
    if (skipTransition.current === "sync") {
      skipTransition.current = null;
      return;
    }

    applyTheme(theme);
  }, [theme, isServer]);

  if (isServer) {
    return (
      <button type="button" className="icon-button theme-toggle cursor-pointer" aria-label={dictionary.navigation.changeTheme}>
        <SunIcon aria-hidden="true" className="w-5 h-5" reducedMotion={reducedMotion} />
      </button>
    );
  }

  const dark = theme === "dark";
  return (
    <button type="button" onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
      className="icon-button theme-toggle cursor-pointer"
      aria-label={dark ? dictionary.navigation.lightTheme : dictionary.navigation.darkTheme} aria-pressed={dark}>
      {dark ? (
        <MoonIcon aria-hidden="true" className="w-5 h-5" reducedMotion={reducedMotion} />
      ) : (
        <SunIcon aria-hidden="true" className="w-5 h-5" reducedMotion={reducedMotion} />
      )}
    </button>
  );
}
