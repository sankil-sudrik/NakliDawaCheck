"use client";

import { Toaster as Sonner } from "sonner";

/** Bottom-centre toasts that disappear after 3 seconds. */
export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      duration={3000}
      theme="light"
      toastOptions={{
        style: {
          background: "var(--color-ink)",
          color: "#fff",
          border: "none",
          borderRadius: "14px",
          fontSize: "15px",
        },
      }}
    />
  );
}
