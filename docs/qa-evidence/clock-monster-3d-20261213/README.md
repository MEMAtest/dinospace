# Time Teller and Monster Math • 13 December 2026

Two independent Chromium rehearsals used synthetic saves, blocked service workers and intercepted provider calls. Phone and tablet used touch emulation at 390 × 844 and 820 × 1100, with reduced motion on tablet. Desktop used 1440 × 900. These are browser sizes, not physical devices.

Luna played the first chapter of each game per size. Terra solved all 108 rounds. The first run flagged 15 short-lived overlaps as the clock resized on tablet. The practice clock was small, Monster Math repeated a result, subtraction had no distinct group to remove and the jumping monster could be clipped at an endpoint. These observations led to changes before release.

The follow-up covered 36 rounds by Luna and 72 by Terra, including all clock chapters on tablet. The tests exercised practice dragging, noon wraparound, hand angles, wrong answers, clues, counter selection, removing and restoring counters, guided jumps, playback events, held explanations, chapter saving, reload, replay and Back. The last CSS correction sized the Take away button so that it no longer competed with the ten frame. Both agents checked this on three sizes. An additional regression pass exercised the four earlier games on this shared renderer.

The screenshots show corrected previews. The public rehearsal covers opening chapters. See results.json for hashes and per-size outcomes.

On the final build, Luna checked 14 − 8 and Terra checked 11 − 9. Take away and Put them back measured 196 × 46, 418 × 46 and 652 × 46 CSS pixels on phone, tablet and desktop respectively. Terra confirmed the restored board matched the original pixels at every size. Luna repeated the exit check with the in-progress confirmation after the first test expected a direct exit.

The dialog and page each have a Back destination. Scoping the test to the open dialog confirmed Keep playing followed by a successful return to Maths Missions. The final three-size undo replay used 19 − 3.
