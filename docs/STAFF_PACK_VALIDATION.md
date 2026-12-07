# Practice-period staff pack validation

The device check uses the app from `f9886de`, one synthetic practice script and an ordinary printer. Open the supplied owner preview on the iPad, or serve the same app with the documented local setup. Use a Safari Private tab for the test script so it has separate browser storage from your regular workspace. Save the fixture to Files. [Local setup](../README.md#run-locally) · [Week 7 test script](examples/week-7-staff-pack.json)

| Check | Result so far |
| --- | --- |
| Automated suite | `npm run verify` passed 68 static asset checks, 136 tests and 9,360 formation matchups. Existing saved-play, replay and workspace compatibility fixtures remain in the suite. |
| Browser and print output | Chromium opened the preview, imported the test file, switched periods and rotated the tablet-sized touch viewport. The selected headings, call sheet and staff download kept the original rep numbers. Generated PDF checks covered the scout card, call sheet and wristband. The one-page Team pass wristband PDF contained codes 07, 11, 12 and 15. Its cut border measured 252 × 144 points, exactly 3.5 × 2 inches in the PDF. |
| Offline playback | The already-loaded standalone Duo packet played and scrubbed in offline Chromium. A fresh offline Chromium session also rendered the downloaded HTML bytes, displayed the diagram and played and scrubbed the clip with no additional resource requests. Opening the downloaded file from iPad Files remains a device check. |
| Linux WebKit 26.5 | Tablet-sized touch navigation, rotation, the filtered call sheet and the 3.5 × 2 inch wristband print layout passed. WebKit opened the actual downloaded Duo HTML from disk in a fresh session with HTTP and HTTPS blocked, displayed its diagram, then played and scrubbed the replay with offline mode enabled. |
| Physical iPad Safari and printer | Pending. Record both offline paths separately and measure the printed insert. |

## iPad and paper checklist

1. **Import and navigate.** In Safari, open Blitz Board and go to **Practice → Script settings and sharing → Import script**. Pick the Week 7 fixture from Files, then open **Staff install**. **All periods** shows five cards. Choose **Team pass** and open **Field view**. Rotate the iPad and use Next and the picker to reach rep 5. Expect **Card 4 of 4**. Exit Field view and choose **Call sheet only**. The rows should be reps **1, 2, 3, 5**, in that order.
2. **Check the pack offline.** Choose **Inside run** and **Both sides**, check that **4 · Duo** is the only card, and tap **Download staff file**. In the supplied preview, open **Open the sample Duo replay** in Safari while connected. Keep the tab open, enable Airplane Mode, and confirm Wi-Fi is off. Open **Replay pinned snap**, tap **Play**, and scrub the timeline. Separately try opening the downloaded HTML from Files while offline. Record whether it plays or opens as source or a static file preview.
3. **Print the wristband.** Reconnect, return to **Staff install → Team pass → QB wristbands**, and confirm codes **07, 11, 12, 15**. Set **3.5 in** wide and **2 in** high. Choose **Print or save PDF**, print at **100%** or **Actual size**, and measure the cut border on the paper. If AirPrint scales it, save the PDF and print through a viewer with an Actual size option. Check that the calls are readable in the insert.

Record the iPad model, iPadOS version, orientation, touch navigation result, loaded Safari replay result, saved HTML reopen result, printer or print path, and measured width and height. Report any failure with the step and what appeared on screen or paper. Keep this release check separate from independent coach grading of the football assignments.
