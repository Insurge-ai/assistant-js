#!/usr/bin/env node
// init: the assistant in the app in this folder (init.mjs, beside this file).
//
// verify: will the tag work on a site? Asks the server the tag comes from, with no browser:
//
//   npx @insurge-ai/assistant verify https://demo.insurgeai.com/embed/YOUR_CODE.js --origin https://app.example.com
//
// Exit code 0: it will. 1: something stops it (said, with what puts it right).
// 2: it couldn't be asked. So it can sit in your deploy checks. What only a
// page can tell (your Content-Security-Policy, the microphone, what your page
// gives it) is for `await InsurgeDemo.check()` in the browser's console.
import { fileURLToPath } from "node:url";
import { realpathSync } from "node:fs";

import { init, USAGE as INIT_USAGE } from "./init.mjs";

const VERIFY_USAGE = `Usage: npx @insurge-ai/assistant verify <the tag's address> [--origin https://app.example.com] [--json]

  Will the tag work on that site? Exit code 0 when it will, 1 when something stops it.`;
const DOCS = "https://docs.insurgeai.com/docs/developers/assistant/troubleshooting";

/** The address as the agent's list of sites has it, or "" when it is none. */
function siteOf(text) {
  try {
    const url = new URL(text);
    return /^https?:$/.test(url.protocol) ? url.origin : "";
  } catch {
    return "";
  }
}

/** @returns {Promise<{ exit: 0 | 1 | 2, lines: string[], problems: object[] }>} */
export async function verify(src, origin, ask = fetch) {
  const say = (exit, lines, problems = []) => ({ exit, lines: [].concat(lines), problems });
  let tag;
  try {
    tag = new URL(src);
  } catch {
    return say(2, `"${src}" isn't an address. Copy the tag's src from the Insurge dashboard: open the agent, then Install.`);
  }
  if (!/^https?:$/.test(tag.protocol) || !/\/embed\/[^/]+\.js$/.test(tag.pathname)) {
    return say(2, `${src} isn't a tag's address: it looks like https://demo.insurgeai.com/embed/YOUR_CODE.js.`);
  }
  const site = origin ? siteOf(origin) : "";
  if (origin && !site) return say(2, `"${origin}" isn't a site's address. Give it whole: https://app.example.com.`);
  tag.search = new URLSearchParams({ check: "json", ...(site && { origin: site }) }).toString();
  let state;
  try {
    const answer = await ask(tag, { signal: AbortSignal.timeout(15000) });
    state = answer.ok ? await answer.json() : null;
    if (!state) return say(2, `${tag.host} answered ${answer.status}. Is the address right?`);
  } catch (err) {
    return say(2, `${tag.host} couldn't be asked (${err?.cause?.code ?? err?.message ?? err}). Is this machine online?`);
  }
  const problems = state.problems ?? [];
  const lines = problems.flatMap((p) => [`${p.stops ? "✗" : "!"} ${p.text}`, `  Fix: ${p.fix}`, `  ${p.docs}`]);
  // Without a site there is only on or off.
  if (!problems.length && state.on === false) lines.push("✗ This tag is switched off. Add --origin with your site to see why.", `  ${DOCS}`);
  if (!problems.length && state.on == null) return say(2, "The server couldn't tell just now. Try again in a minute.");
  if (problems.some((p) => p.stops) || state.on === false) return say(1, lines, problems);
  return say(0, [...lines, site ? `✓ The tag is on, and will work on ${site}.` : "✓ The tag is on. Add --origin with your site to check that it is listed."], problems);
}

async function main(args) {
  const [command, ...rest] = args;
  if (command === "init") return init(rest, { verify });
  if (command !== "verify") {
    const asked = ["--help", "-h", "help"].includes(command);
    (asked ? console.log : console.error)(`${INIT_USAGE}\n\n${VERIFY_USAGE}`);
    return asked ? 0 : 2;
  }
  const json = rest.includes("--json");
  const at = rest.indexOf("--origin");
  const origin = at >= 0 ? rest[at + 1] ?? "" : "";
  const src = rest.find((one, i) => !one.startsWith("--") && (at < 0 || i !== at + 1));
  if (!src || (at >= 0 && !origin)) {
    console.error(VERIFY_USAGE);
    return 2;
  }
  const { exit, lines, problems } = await verify(src, origin);
  if (json) console.log(JSON.stringify({ ok: exit === 0, problems, said: lines }, null, 2));
  else (exit ? console.error : console.log)(lines.join("\n"));
  return exit;
}

// npm runs it through a link.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
