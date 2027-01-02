"""Run with Playwright against an existing Blitz Board server.

Example: python tests/browser/practice-navigation.py --url http://127.0.0.1:4173/
Use --executable-path to test a system Chromium, or --browser webkit for WebKit.
"""

import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright


EXAMPLES = Path(__file__).resolve().parents[2] / "docs" / "examples"
PRACTICE_KEY = "blitz-board-practice-v1"
DRAFT_KEY = "blitz-board-draft-v1"
RECORD_MARKERS = """
const fillText = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function (label, x, y, ...rest) {
    if (this.canvas.id === "field" && (label === "M" || label === "N")) {
        (window.practiceMarkers ??= {})[label] = x;
    }
    return fillText.call(this, label, x, y, ...rest);
};
"""


def tap_or_click(locator, touch):
    (locator.tap if touch else locator.click)()


def import_script(page, fixture, summary, touch):
    tap_or_click(page.locator("#open-practice"), touch)
    settings = page.locator("#practice-settings")
    if not settings.evaluate("details => details.open"):
        tap_or_click(settings.locator("summary"), touch)
    with page.expect_file_chooser() as chooser:
        tap_or_click(page.locator("#practice-import"), touch)
    chooser.value.set_files(fixture)
    expect(page.locator("#practice-summary")).to_contain_text(summary)


def expect_start(page, title):
    expect(page.locator("#film-matchup")).to_have_text(title)
    expect(page.locator("#pitch")).to_have_attribute("data-status", "pre-snap")
    expect(page.locator("#clock")).to_have_text("0.00 s")
    expect(page.locator("#run-play")).to_have_text("Run play")
    expect(page.locator("#time-slider")).to_be_disabled()
    expect(page.locator("#return-practice")).to_be_visible()
    expect(page.locator("#practice-next")).to_be_visible()


def test_pinned_navigation(page, touch):
    first = "Left hash · Trips Poach · stock call"
    second = "Left hash · Trips Poach · helper locked"
    third = "Left hash · Bunch Box · stock call"
    import_script(page, EXAMPLES / "trips-bunch-coach-review.json", "8 pinned replays", touch)
    snapshot = page.evaluate(
        "keys => keys.map(key => localStorage.getItem(key))", [PRACTICE_KEY, DRAFT_KEY]
    )

    tap_or_click(page.get_by_role("button", name="Open on field", exact=True), touch)
    expect_start(page, "Rep 1 of 8 · " + first)
    expect(page.locator("#practice-prev")).to_be_disabled()
    expect(page.locator("#defense-call-name")).to_contain_text("Trips Poach")

    tap_or_click(page.locator("#practice-next"), touch)
    expect_start(page, "Rep 2 of 8 · " + second)
    tap_or_click(page.locator("#practice-next"), touch)
    expect_start(page, "Rep 3 of 8 · " + third)
    expect(page.locator("#defense-call-name")).to_contain_text("Bunch Box")
    tap_or_click(page.locator("#practice-prev"), touch)
    tap_or_click(page.locator("#practice-prev"), touch)
    expect_start(page, "Rep 1 of 8 · " + first)

    tap_or_click(page.locator("#run-play"), touch)
    expect(page.locator("#pitch")).to_have_attribute("data-status", "running")
    tap_or_click(page.locator("#open-coverage"), touch)
    handoff = page.locator("#coverage-events button").filter(has_text="SS passed H over the top to FS")
    tap_or_click(handoff, touch)
    expect(page.locator("#clock")).to_have_text("1.47 s")
    tap_or_click(page.locator("#rewind"), touch)
    expect_start(page, "Rep 1 of 8 · " + first)
    expect(page.locator("#practice-next")).to_be_enabled()

    tap_or_click(page.locator("#return-practice"), touch)
    tap_or_click(page.get_by_role("button", name="Watch rep 1 " + first, exact=True), touch)
    expect(page.locator("#pitch")).to_have_attribute("data-status", "running")
    tap_or_click(page.locator("#practice-next"), touch)
    expect_start(page, "Rep 2 of 8 · " + second)
    assert page.evaluate(
        "keys => keys.map(key => localStorage.getItem(key))", [PRACTICE_KEY, DRAFT_KEY]
    ) == snapshot


def test_mixed_navigation(page, touch, directory):
    fixture = json.loads((EXAMPLES / "week-7-staff-pack.json").read_text())
    reps = fixture["script"]["reps"]
    fixture["script"]["reps"] = [reps[0], reps[4], reps[3]]
    file = Path(directory) / "mixed-practice.json"
    file.write_text(json.dumps(fixture))

    import_script(page, file, "3 reps", touch)
    tap_or_click(page.locator("#practice-run"), touch)
    expect_start(page, "Rep 1 of 3 · 90 Cross")
    tap_or_click(page.locator("#run-play"), touch)
    expect(page.locator("#pitch")).to_have_attribute("data-status", "running")
    tap_or_click(page.locator("#rewind"), touch)
    expect_start(page, "Rep 1 of 3 · 90 Cross")

    tap_or_click(page.locator("#practice-next"), touch)
    expect_start(page, "Rep 3 of 3 · Duo")
    expect(page.locator("#practice-next")).to_be_disabled()
    tap_or_click(page.locator("#practice-prev"), touch)
    expect_start(page, "Rep 1 of 3 · 90 Cross")


def test_box_alignment(page, touch):
    import_script(page, EXAMPLES / "bunch-box-hash-review.json", "6 pinned replays", touch)
    tap_or_click(page.locator("#practice-run"), touch)
    for index, side in [(1, "Left"), (4, "Right")]:
        expect_start(page, f"Rep {index} of 6 · {side} hash · Bunch {side} to the short side")
        staged = page.evaluate("window.practiceMarkers")
        tap_or_click(page.locator("#run-play"), touch)
        page.locator("#time-slider").evaluate("""
            slider => {
                slider.value = slider.min;
                slider.dispatchEvent(new Event("input"));
            }
        """)
        expect(page.locator("#pitch")).to_have_attribute("data-status", "paused")
        at_snap = page.evaluate("window.practiceMarkers")
        assert at_snap == staged, f"{side} hash defenders shifted laterally at the snap"
        direction = -1 if side == "Left" else 1
        assert (staged["N"] - staged["M"]) * direction > 0
        tap_or_click(page.locator("#rewind"), touch)
        assert page.evaluate("window.practiceMarkers") == staged
        if index == 1:
            for _ in range(3):
                tap_or_click(page.locator("#practice-next"), touch)


def test_corner_lane(page, touch):
    import_script(page, EXAMPLES / "corner-lane-review.json", "8 pinned replays", touch)
    tap_or_click(page.locator("#practice-run"), touch)
    for _ in range(5):
        tap_or_click(page.locator("#practice-next"), touch)
        expect(page.locator("#pitch")).to_have_attribute("data-status", "pre-snap")
    tap_or_click(page.locator("#run-play"), touch)
    expect(page.locator("#review-reads")).not_to_have_attribute("hidden", "", timeout=14000)
    tap_or_click(page.locator("#open-film"), touch)
    tap_or_click(page.locator("#review-reads"), touch)
    expect(page.locator("#reads-dialog")).to_contain_text("lane closed (MIKE)")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4173/")
    parser.add_argument("--browser", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--executable-path")
    args = parser.parse_args()
    layouts = [(1440, 900, False), (1024, 768, True), (390, 844, True)]
    with sync_playwright() as pw, TemporaryDirectory() as directory:
        browser = getattr(pw, args.browser).launch(executable_path=args.executable_path)
        for width, height, touch in layouts:
            options = {
                "viewport": {"width": width, "height": height},
                "is_mobile": touch,
                "has_touch": touch,
            }
            with browser.new_context(**options) as context:
                page = context.new_page()
                page.add_init_script(RECORD_MARKERS)
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                assert page.goto(args.url).status == 200
                expect(page.locator("#offense-call-name")).not_to_be_empty()
                test_pinned_navigation(page, touch)
                assert page.reload().status == 200
                expect(page.locator("#offense-call-name")).not_to_be_empty()
                test_mixed_navigation(page, touch, directory)
                tap_or_click(page.locator("#return-practice"), touch)
                tap_or_click(page.locator('#practice-dialog [data-close="practice-dialog"]'), touch)
                test_box_alignment(page, touch)
                assert page.reload().status == 200
                expect(page.locator("#offense-call-name")).not_to_be_empty()
                test_corner_lane(page, touch)
                assert not errors, errors
            print(f"{args.browser} {width} × {height}: practice navigation passed.")


if __name__ == "__main__":
    main()
