"""Run from the repo with Playwright and Chromium. No server or user data."""
import json
import shutil
import subprocess
from playwright.sync_api import sync_playwright

html = subprocess.check_output(["node", "scripts/review-corner.mjs"], text=True)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    for width, height in [(1280, 850), (1024, 768), (390, 844)]:
        page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(5000)
        page.set_content(html)
        assert page.locator("svg").count() == 2, errors
        for i in range(7):
            assert page.locator("#time").inner_text() == "0.00 s · 0/180"
            page.tap("#scan")
            if i == 0:
                page.fill("#note", "grade <test>")
                page.tap("#play")
                page.wait_for_function("document.querySelector('#scrub').value > 46")
                page.tap("#play")
                page.tap("#back")
                page.tap("#step")
            if i == 1:
                page.tap("#turn")
                assert "55/180" in page.locator("#time").inner_text()
                page.tap("#seen")
                assert "62/180" in page.locator("#time").inner_text()
            page.get_by_role("button", name="A", exact=True).tap()
            page.tap("#reveal")
            assert "Track width" in page.locator("#panels").inner_text()
            assert page.evaluate("document.body.scrollWidth<=innerWidth")
            if i == 6:
                page.tap("#scheduled button")
                assert "68/180" in page.locator("#time").inner_text()
                assert "A throws to Z" in page.locator("#scheduled").inner_text()
            if i < 6:
                page.tap("#next")
        for _ in range(6):
            page.tap("#prev")
        assert page.input_value("#note") == "grade <test>"
        page.get_by_role("button", name="B", exact=True).tap()
        with page.expect_download() as dl:
            page.tap("#save")
        data = json.loads(dl.value.path().read_text())["data"]
        assert len(data) == 7
        assert data[0]["vote"] == "B" and not data[0]["votedBeforeReveal"]
        assert all(r["vote"] == "A" and r["votedBeforeReveal"] for r in data[1:])
        assert not errors, errors
        print(width, "passed")
        page.close()
    browser.close()
