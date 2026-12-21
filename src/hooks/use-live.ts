"use client";

import { useEffect } from "react";

export function useLive(onChange: () => void) {
  useEffect(() => {
    const source = new EventSource("/api/events");
    source.onmessage = () => onChange();
    const poll = window.setInterval(onChange, 4000);
    return () => {
      source.close();
      window.clearInterval(poll);
    };
  }, [onChange]);
}
