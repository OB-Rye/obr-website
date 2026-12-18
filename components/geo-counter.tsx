"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function GeoCounter() {
  const pathname = usePathname();
  const lastPathname = useRef<string | null>(null);

  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    fetch("/api/geo-hit", {
      method: "POST",
      credentials: "omit",
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}
