import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AssistantProvider } from "@insurge-ai/assistant/react";

import { App } from "./App";
import "./app.css";

const tag = import.meta.env.VITE_INSURGE_TAG; // in .env.local

createRoot(document.getElementById("root")!).render(
  <StrictMode>{tag ? <AssistantProvider src={tag}><App /></AssistantProvider> : <App />}</StrictMode>,
);
