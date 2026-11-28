"use client";

// Selected city (ЕКАТТЕ code), shared by every screen and kept in localStorage.

import { useSyncExternalStore } from "react";

const KEY = "tsenko.city";

/** Burgas (ЕКАТТЕ 07079): the hackathon city, used until the visitor picks one. */
export const DEFAULT_CITY = "07079";
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // storage blocked (e.g. some private modes)
  }
}

export function useCityCode(): string | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function setCityCode(code: string) {
  try {
    localStorage.setItem(KEY, code);
  } catch {
    // ignore: the choice just won't persist
  }
  listeners.forEach((l) => l());
}
