// The hooks in a real React, against a stand-in InsurgeDemo that writes down
// every call. Bundled and run by hooks_in_browser.py.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";

import { AssistantProvider, useAction, useFacts, useLimits, useOn, usePanel, usePlaybook, useReady, useSettle } from "../src/react.tsx";

const log: string[] = [];
const heard: Record<string, (x: unknown) => void> = {};
const registered: Record<string, any> = {};
(window as any).InsurgeDemo = {
  action(d: any) { log.push("action " + d.name); registered[d.name] = d; return () => log.push("gone " + d.name); },
  playbook(d: any) { log.push("playbook " + d.key); return () => log.push("gone playbook " + d.key); },
  settle(d: any) { log.push("settle " + d.key); return () => log.push("gone settle " + d.key); },
  panel(d: any) { log.push("panel " + (d.title || "")); return () => log.push("gone panel"); },
  context(f: any) { log.push("context " + JSON.stringify(f)); return true; },
  limits(d: any) { log.push("limits " + JSON.stringify(d)); return true; },
  on(type: string, hear: (x: unknown) => void) { log.push("on " + type); heard[type] = hear; return () => log.push("gone on " + type); },
};
(window as any).__log = log;
(window as any).__heard = heard;
(window as any).__registered = registered;

let setCount!: (n: number) => void;
let setScreen!: (s: string) => void;
let setShown!: (b: boolean) => void;
const got: unknown[] = [];
(window as any).__got = got;
const ready: string[] = [];
(window as any).__ready = ready;

function Screen({ name }: { name: string }) {
  const [count, set] = useState(0);
  setCount = set;
  useFacts({ screen: name, role: "Front desk" });
  useAction({ name: "find_" + name, title: "Find", effect: "read", execute: () => "count " + count }, [name]);
  usePlaybook({ key: "setup", title: "Set up", steps: [] });
  useSettle({ key: "open-" + name, title: "What is open", items: () => [], answer: () => {} });
  useOn("handback", (end) => got.push([name, count, end]));
  return null;
}

function App() {
  const [screen, s] = useState("patients");
  const [shown, sh] = useState(true);
  setScreen = s; setShown = sh;
  const is = useReady();
  if (ready.at(-1) !== is) ready.push(is);
  usePanel({ title: "Helper" });
  useLimits({ never: ["Delete"] });
  return shown ? <Screen name={screen} /> : null;
}

const root = createRoot(document.getElementById("root")!);
const step = (fn: () => void) => flushSync(fn);
(window as any).__steps = {
  mount: () => step(() => root.render(<AssistantProvider src="https://chat.example/embed/x.js"><App /></AssistantProvider>)),
  count: (n: number) => step(() => setCount(n)),
  screen: (s: string) => step(() => setScreen(s)),
  hide: () => step(() => setShown(false)),
  unmount: () => step(() => root.unmount()),
};
