"""The React hooks in a real browser: what registers when, what the functions
see, and that everything is taken away again. Needs `npm run build` first
(esbuild comes with tsup) and Playwright for python3.13.

    python3.13 scripts/hooks_in_browser.py      # from assistant/
"""

import asyncio
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
PKG = HERE.parent


def bundle() -> str:
    out = Path(tempfile.mkdtemp()) / "page.js"
    subprocess.run(
        [str(PKG / "node_modules" / ".bin" / "esbuild"), str(HERE / "hooks-page.tsx"), "--bundle",
         "--format=iife", "--jsx=automatic", f"--outfile={out}", "--define:process.env.NODE_ENV=\"development\"",
         "--log-level=warning"],
        check=True, env={"NODE_PATH": str(PKG / "node_modules"), "PATH": "/usr/bin:/bin"},
    )
    return out.read_text()


async def main() -> int:
    js = bundle()
    fails = 0

    def check(what: str, ok: bool, seen: object = None) -> None:
        nonlocal fails
        print(("  ok   " if ok else "  FAIL ") + what + ("" if ok else f"\n       saw: {seen}"))
        fails += 0 if ok else 1

    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page()
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        await page.set_content('<div id="root"></div>')
        await page.add_script_tag(content=js)
        log = lambda: page.evaluate("window.__log.slice()")

        await page.evaluate("__steps.mount()")
        first = await log()
        check("mounted: panel, limits, facts, action, playbook, list, listener, once each",
              sorted(first) == sorted(['panel Helper', 'limits {"never":["Delete"]}',
                                       'context {"screen":"patients","role":"Front desk"}',
                                       'action find_patients', 'playbook setup', 'settle open-patients', 'on handback']), first)
        tags = await page.evaluate("[...document.querySelectorAll('script[data-insurge-assistant]')].map(s => s.src)")
        check("the provider put the tag on the page once", tags == ["https://chat.example/embed/x.js"], tags)

        # Its address is nobody's, so the file never comes.
        await page.wait_for_function("window.__ready.at(-1) !== 'loading'", timeout=15000)
        is_ready = await page.evaluate("window.__ready")
        check("a tag whose file never loads: useReady() goes from loading to off", is_ready == ["loading", "off"], is_ready)
        why = await page.evaluate("InsurgeDemo.check().then((r) => [r.ok, r.problems[0].code])")
        check("and check() says why", why == [False, "tag_not_loaded"], why)

        await page.evaluate("__steps.count(5)")
        check("a re-render with new state registers nothing again", await log() == first, await log())
        said = await page.evaluate("window.__registered.find_patients.execute()")
        check("the registered execute sees the newest state", said == "count 5", said)
        await page.evaluate("window.__heard.handback({status:'done'})")
        got = await page.evaluate("window.__got")
        check("the listener sees the newest state too", got == [["patients", 5, {"status": "done"}]], got)

        await page.evaluate("__steps.screen('orders')")
        now = (await log())[len(first):]
        check("another screen: the old action goes, the new one comes, facts are sent again",
              "gone find_patients" in now and "action find_orders" in now
              and 'context {"screen":"orders","role":"Front desk"}' in now
              and not any(x.startswith("playbook") or x.startswith("gone playbook") for x in now), now)

        check("the list of questions follows its key, with no deps given",
              "gone settle open-patients" in now and "settle open-orders" in now, now)

        before = len(await log())
        await page.evaluate("__steps.hide()")
        now = (await log())[before:]
        check("the screen unmounted: its action, playbook, list and listener are taken away",
              sorted(now) == sorted(["gone find_orders", "gone playbook setup", "gone settle open-orders", "gone on handback"]), now)

        before = len(await log())
        await page.evaluate("__steps.unmount()")
        now = (await log())[before:]
        check("the app unmounted: the panel goes; limits stay (they only get tighter)", now == ["gone panel"], now)
        check("no errors in the page", not errors, errors)
        await b.close()
    print("all fine" if not fails else f"{fails} failed")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
