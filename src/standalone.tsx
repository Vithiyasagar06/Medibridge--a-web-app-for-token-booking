import React from "react";
import { createRoot } from "react-dom/client";
import { MediBridgeProvider } from "@/lib/store";
import HomePage from "@/app/page";

const container = document.getElementById("root");
if (container) {
  createRoot(container).render(
    <React.StrictMode>
      <MediBridgeProvider>
        <HomePage />
      </MediBridgeProvider>
    </React.StrictMode>
  );
}
