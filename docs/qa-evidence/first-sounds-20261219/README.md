# First sounds · 19 December 2026 · v184

| Phone | Before | Live |
|---|---|---|
| [Letter Launch](https://dinospace.netlify.app/#/play/letters) | ![Previous launch](letters-before.jpg) | ![Play immediately](letters-live.jpg) |
| [Sound Safari](https://dinospace.netlify.app/#/play/phonics) | ![Previous safari](phonics-before.jpg) | ![Drag a sound](phonics-live.jpg) |
| Blending | ![First draft](blend-draft.jpg) | ![Visible choices](blend-live.jpg) |

The first local phone run found missing Refresh on Letter Launch. Terra identified a mostly empty Blend stage on the first hosted draft. The revision shows the choices from the beginning and enables them after all sounds. The revised gateway and the pinned backend matched on 12 assets. 888 automated tests passed.

Luna and Terra independently ran each game on 390×844 and 820×1180 touch and 1440×900 desktop with keyboard in muted headless Chromium. Each passed six runs with 36 opening questions on the revised preview, then the same matrix live. Covered wrong-answer recovery, drag, pause, manual and automatic advance, reloading, next chapter, replay and Back. Terra also cancelled drags. Separate phone runs completed all 27 Letter Launch and 18 Safari questions on both builds, including partial word, blend and segment restoration. Synthetic profiles only. No paid API calls.

All 115 Letter Launch prompt entries mapped to 110 decodable clips. All 25 Daniel files decoded locally. Each tester observed playback for all six matching Safari sounds per viewport. Terra recorded 109 live playback events across six runs. Audio stayed muted, so pronunciation and speaker quality were not judged. Safari uses 18 picture cells. Letter Launch still uses some emoji (9 of 18 first-stage pictures on Terra’s live run). Safari measured one extra vertical pixel with controls accessible. Physical hardware remains untested.
