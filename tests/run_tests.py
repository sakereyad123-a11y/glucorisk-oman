"""Run the GlucoRisk Oman test page headless and print the results.

Usage (from the repo root):
    pip install playwright && playwright install chromium
    python tests/run_tests.py            # serves the repo on localhost:8765 and runs tests/index.html
Or simply open tests/index.html on the live site in any browser:
    https://sakereyad123-a11y.github.io/glucorisk-oman/tests/
"""
import asyncio, functools, http.server, os, sys, threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def serve(port=8765):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    handler = functools.partial(Quiet, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


async def main():
    from playwright.async_api import async_playwright
    srv = serve()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page()
        await page.goto("http://127.0.0.1:8765/tests/index.html")
        await page.wait_for_function("window.TEST_RESULT", timeout=30000)
        print(await page.inner_text("#out"))
        r = await page.evaluate("window.TEST_RESULT")
        print(f"\n{r['pass']} passed, {r['fail']} failed")
        await b.close()
    srv.shutdown()
    sys.exit(1 if r["fail"] else 0)


if __name__ == "__main__":
    asyncio.run(main())
