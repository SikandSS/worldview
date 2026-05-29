"use client";

import { useEffect, useState } from "react";
import { WorldviewApp } from "@/components/WorldviewApp";

/**
 * Renders a stable black shell on server + first client paint, then mounts the
 * full app. Avoids hydration mismatches from localStorage, dynamic(ssr:false),
 * and browser extensions mutating the tree before hydrate.
 */
export function WorldviewClient() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className="relative h-dvh w-full overflow-hidden bg-black"
        aria-busy="true"
        aria-label="Loading WORLDVIEW"
      />
    );
  }

  return <WorldviewApp />;
}
