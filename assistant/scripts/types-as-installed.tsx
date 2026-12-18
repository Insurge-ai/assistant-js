// The built types, read the way an app that installed the package reads them: by its name,
// through package.json's "exports", on TypeScript's strictest module setting and with library
// checks on. `npm run build` ends with it.
import { assistant, ready, type CheckReport, type Grid, type Problem } from "@insurge-ai/assistant";
import { useOn, useReady } from "@insurge-ai/assistant/react";

export function Help() {
  const state: "loading" | "ready" | "off" = useReady();
  useOn("error", (problem) => { const same: Problem = problem; console.log(same.code); });
  return <p>{state}</p>;
}

export async function look(): Promise<CheckReport> {
  await ready();
  return assistant().check();
}

export const cells = (grid: Grid) => grid;

// @ts-expect-error A type file that can't be found turns everything into "any", and this would pass.
assistant().notACall();
