"use client";

import React, { createContext, useContext, useState } from "react";

export interface Slide {
  id: string;
  src: string; // object URL or data URL
  name: string;
}

interface SlidesContextValue {
  slides: Slide[];
  setSlides: React.Dispatch<React.SetStateAction<Slide[]>>;
}

const SlidesContext = createContext<SlidesContextValue | null>(null);

export function SlidesProvider({ children }: { children: React.ReactNode }) {
  const [slides, setSlides] = useState<Slide[]>([]);

  return (
    <SlidesContext.Provider value={{ slides, setSlides }}>
      {children}
    </SlidesContext.Provider>
  );
}

export function useSlides() {
  const ctx = useContext(SlidesContext);
  if (!ctx) throw new Error("useSlides must be used inside SlidesProvider");
  return ctx;
}
