// @insurge-ai/assistant/react: the same calls as hooks. Each one registers
// when its component mounts and takes the thing away when it unmounts, so a
// screen's actions exist only while that screen is up.
//
//   <AssistantProvider src="https://demo.insurgeai.com/embed/YOUR_CODE.js">
//     <App />
//   </AssistantProvider>
//
//   function Patients() {
//     useFacts({ screen: "Patients", role: user.role });
//     useAction({ name: "find_patient", title: "Find a patient", effect: "read", ..., execute: ... });
//   }
//
// The functions in a definition (execute, preview, there…) always see your
// component's newest state; the rest (name, title, schema) is read when it
// registers, and again whenever one of `deps` changes.

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { assistant, following, install, ready, takeAway, type InstallOptions } from "./index";
import type {
  Action, ChatPlace, Ending, Files, InsurgeDemo, Limits, OpenList, Panel, Playbook, Problem, Records,
} from "./index";

const Assistant = createContext<InsurgeDemo | null>(null);

export interface AssistantProviderProps extends InstallOptions {
  children?: ReactNode;
}

/** Puts the tag on the page once, for everything inside it. */
export function AssistantProvider({ children, ...opts }: AssistantProviderProps) {
  const ref = useRef<InsurgeDemo | null>(null);
  if (ref.current === null && typeof window !== "undefined") ref.current = install(opts);
  return <Assistant.Provider value={ref.current}>{children}</Assistant.Provider>;
}

/** The object to call directly: ask(), open(), start(), showMe()… Outside a
 *  provider it is the page's own (the tag put there by hand, or the queue). */
export function useAssistant(): InsurgeDemo | null {
  const given = useContext(Assistant);
  if (given) return given;
  return typeof window === "undefined" ? null : assistant();
}

/** "loading" until the tag has loaded, then "ready"; "off" when it can't work
 *  here, so your own help can show in its place. `check()` says why. */
export function useReady(): "loading" | "ready" | "off" {
  const on = useAssistant();
  const [is, set] = useState<"loading" | "ready" | "off">("loading");
  useEffect(() => {
    let here = true;
    if (on) void ready().then((yes) => { if (here) set(yes ? "ready" : "off"); });
    return () => { here = false; };
  }, [on]);
  return is;
}

/** Registers while mounted; `make` is called with the newest definition. */
function useRegistered<T extends object>(
  def: T | null | undefined,
  deps: readonly unknown[],
  register: (on: InsurgeDemo, def: T) => unknown,
): void {
  const on = useAssistant();
  const newest = useRef(def);
  newest.current = def;
  useEffect(() => {
    if (!on || !newest.current) return;
    const result = register(on, following(newest as { current: T }));
    return () => takeAway(result);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, !def, ...deps]);
}

/** One thing your app can do, while this component is up. */
export function useAction<Input = any>(def: Action<Input> | null | undefined, deps: readonly unknown[] = []): void {
  useRegistered(def, [def?.name, ...deps], (on, d) => on.action(d));
}

/** A kind of record people name ("deal"), for fields with `record: kind`. */
export function useRecords<T = any>(kind: string, def: Records<T> | null | undefined, deps: readonly unknown[] = []): void {
  useRegistered(def, [kind, ...deps], (on, d) => on.records(kind, d));
}

/** A job of several steps it can take them through. */
export function usePlaybook(def: Playbook | null | undefined, deps: readonly unknown[] = []): void {
  useRegistered(def, [def?.key, ...deps], (on, d) => on.playbook(d));
}

/** What only the person can answer, kept by your page as a list. */
export function useSettle(def: OpenList | null | undefined, deps: readonly unknown[] = []): void {
  useRegistered(def, [def?.key, ...deps], (on, d) => on.settle(d));
}

/** Files they can give in the chat. */
export function useFiles(def: Files | null | undefined, deps: readonly unknown[] = []): void {
  useRegistered(def, deps, (on, d) => on.files(d));
}

/** Our whole conversation in a column of your page. null: no panel. */
export function usePanel(opts: Panel | null = {}, deps: readonly unknown[] = []): void {
  useRegistered(opts, deps, (on, d) => on.panel(d));
}

/** Our part, drawn inside a chat of your own. */
export function useChat(def: ChatPlace | null | undefined, deps: readonly unknown[] = []): void {
  useRegistered(def, deps, (on, d) => on.chat(d));
}

/** What you know of the person and the screen they are on. Sent again only
 *  when it changes. Each call replaces the last, so keep one per page (the
 *  screen you are on), not one per component. */
export function useFacts(facts: Record<string, unknown> | null | undefined): void {
  const on = useAssistant();
  const key = facts ? JSON.stringify(facts) : "";
  useEffect(() => {
    if (on && facts) on.context(facts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, key]);
}

/** What we never do here. It only gets tighter, so it is not undone. */
export function useLimits(def: Limits | null | undefined): void {
  const on = useAssistant();
  const key = def ? JSON.stringify(def) : "";
  useEffect(() => {
    if (on && def) on.limits(def);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, key]);
}

/** Hears a kind of news while mounted: "handback" when a task we were handed
 *  is over, "line" for each line of ours during one, "error" when something is
 *  wrong, with what puts it right. */
export function useOn(type: "handback", hear: (end: Ending) => void): void;
export function useOn(type: "line", hear: (line: { task: string; id: string; kind: "step" | "said" | "ask"; text: string }) => void): void;
export function useOn(type: "error", hear: (problem: Problem) => void): void;
export function useOn(type: string, hear: (news: any) => void): void;
export function useOn(type: string, hear: (news: any) => void): void {
  const on = useAssistant();
  const newest = useRef(hear);
  newest.current = hear;
  useEffect(() => {
    if (!on) return;
    const result = on.on(type, (news: unknown) => newest.current(news));
    return () => takeAway(result);
  }, [on, type]);
}
