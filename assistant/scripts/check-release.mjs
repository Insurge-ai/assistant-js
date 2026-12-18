// Run by .github/workflows/publish.yml before anything is published:
//   node scripts/check-release.mjs assistant-v0.2.1
// The tag, package.json and the changelog must name the same version. Prints
// what the workflow does next: publish=no when npm has this version already (a
// version on npm can't be replaced), and the dist-tag, so a version like
// 1.0.0-beta.1 never becomes what `npm install` gives.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(dirname(fileURLToPath(import.meta.url)));

/** What is wrong with this release, in words; "" when nothing is. */
export function wrongWith(tag, version, changelog) {
  if (tag !== `assistant-v${version}`) return `The tag is ${tag}, but package.json says ${version}: the tag must be assistant-v${version}.`;
  const heading = changelog.split("\n").find((line) => line.startsWith(`## ${version} `));
  if (!heading || !/ \(\d{4}-\d{2}-\d{2}\)$/.test(heading)) return `CHANGELOG.md has no "## ${version} (YYYY-MM-DD)": move Unreleased under it.`;
  return "";
}

export const distTag = (version) => (version.includes("-") ? "next" : "latest");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { name, version } = JSON.parse(readFileSync(join(here, "package.json"), "utf8"));
  const wrong = wrongWith(process.argv[2], version, readFileSync(join(here, "CHANGELOG.md"), "utf8"));
  if (wrong) {
    console.error(wrong);
    process.exit(1);
  }
  const answer = await fetch(`https://registry.npmjs.org/${name.replace("/", "%2F")}/${version}`);
  if (!answer.ok && answer.status !== 404) throw new Error(`npm answered ${answer.status} when asked for ${name}@${version}`);
  console.error(answer.ok ? `${name}@${version} is on npm already: nothing to publish.` : `${name}@${version} will be published.`);
  console.log(`publish=${answer.ok ? "no" : "yes"}\ndist_tag=${distTag(version)}`);
}
