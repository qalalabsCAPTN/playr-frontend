"use client";

import React, { createContext, useContext } from "react";
import { PLAYR_CONTENT_DEFAULTS } from "@/lib/content/registry";

const PlayrContentContext = createContext<Record<string, string>>(PLAYR_CONTENT_DEFAULTS);

export function PlayrContentProvider({
  fields,
  children,
}: {
  fields?: Record<string, string>;
  children: React.ReactNode;
}) {
  return (
    <PlayrContentContext.Provider value={fields && Object.keys(fields).length > 0 ? fields : PLAYR_CONTENT_DEFAULTS}>
      {children}
    </PlayrContentContext.Provider>
  );
}

export function usePlayrField(key: string, fallback?: string): string {
  const fields = useContext(PlayrContentContext);
  const value = fields[key];
  if (typeof value === "string" && value.trim() && !/[<>]/.test(value)) return value;
  return fallback ?? PLAYR_CONTENT_DEFAULTS[key] ?? "";
}
