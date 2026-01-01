"use client";

import type { ReactNode } from "react";

type Props = {
  sidebar: ReactNode;
  main: ReactNode;
};

export function NotesLayout({ sidebar, main }: Props) {
  return (
    <div className="h-screen flex">
      {/* Left */}
      <div className="shrink-0">{sidebar}</div>

      {/* Right */}
      <div className="flex-1 min-w-0">{main}</div>
    </div>
  );
}
