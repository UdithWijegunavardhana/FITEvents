# Memory demo: find the leak, then fix it

`LiveUpdatesScreen` has four leaks on purpose. Two branches let you compare before and after:

| Branch | What it is |
|---|---|
| `s5-leak-demo-before` | the leaky screen. Each leak is marked `// LEAK:` in the code |
| `s5-leak-demo-after` | the same screen, fixed. It also adds `LiveUpdatesScreen.test.tsx` next to the screen, which fails on the leaky version |

Both branches contain this guide. They are demos. Do not merge them into `main`.

## 1. Before you start

- Dev build on the Android emulator (`yarn android:dev`), Metro (`yarn start`), mock API (`yarn mock`; the emulator reaches it without `adb reverse`). Sign in.
- Open the screen: **Profile** tab > **Live updates (memory demo)**. It opens inside the Home stack, so the back arrow unmounts it.
- The screen shows three numbers: **Updates received**, **Updates in memory** and the app state, then a list of 10 photos.
- Switch between the two versions with:

  ```sh
  git checkout s5-leak-demo-before
  git checkout s5-leak-demo-after
  ```

  After switching, reload the app (`r` in the Metro terminal) so you start from a fresh JS runtime.

## 2. See it on screen first (1 minute)

On the leaky version:

1. Open Live updates. **Updates received** goes up by 1 every second.
2. Go back, open it again, go back, open it again. Do this three or four times.
3. Look at the screen once more: it now counts up 3 or 4 per second, and **Updates in memory** is equal to **Updates received** and never stops growing.

Every visit started a new interval and never stopped the old ones. They keep running when you are on another screen.

## 3. JS memory: heap snapshots in React Native DevTools

The leaked updates are JavaScript objects, so this is a job for the Memory panel.

The numbers in section 5 were measured. The panel names and the retainer chain below come from the DevTools documentation and from reading the code, so run through them once before the lecture.

1. Press **`j`** in the Metro terminal to open React Native DevTools, then open the **Memory** panel.
2. Choose **Heap snapshot**.
3. Stay on **Home**. Click the broom icon, the last icon in the toolbar at the top left (**Collect garbage**; do not click the crossed circle, that deletes your snapshots), then **Take snapshot**. This is Snapshot 1, the baseline.
4. In the app, open Live updates and leave it again, four times. Stay on Home for 30 seconds.
5. Click **Collect garbage** again, then **Take snapshot**. This is Snapshot 2.
6. With Snapshot 2 selected, change the view from **Summary** to **Comparison** and compare it to Snapshot 1.
7. Sort by **# Delta** (or **Size Delta**).

What you should see on the leaky version:

- Large positive deltas for `(string)` and `JSObject(index, label)`. Each update holds 1,000 small records, so every update adds a thousand objects and a thousand strings. In our run, 275 updates were held and the `JSObject(index, label)` row showed +275,000 with `# Deleted` at 0, and `JSObject(id, receivedAt, payload)` showed +275.
- Expand `JSObject(id, receivedAt, payload)`, click one instance and look at the **Retainers** panel at the bottom (it stays empty until an object is selected). Follow the chain upward: it ends in the array that the screen's module keeps (`updateCache`) and in the `setInterval` callback.
- Take a Snapshot 3 after another 30 seconds on Home. The deltas keep growing even though nothing is on screen.

A quick number without snapshots: in the DevTools **Console** run

```js
gc(); HermesInternal.getInstrumentedStats().js_allocatedBytes / 1048576;
```

It prints the live JS heap in MB. Type it as one line, with a lowercase `a` in `js_allocatedBytes`.

The first time you paste into the Console, DevTools shows a warning and blocks the paste. Type `allow pasting`, press Enter, then paste again. That is DevTools' own safety check, not an app error.

## 4. Native memory: Android Studio Profiler

Photos are not JavaScript objects. The decoded pixels live in native memory, which is Android Studio's job. (We did not run these steps in Android Studio ourselves. The labels differ between Android Studio versions, so use the names below as a guide. The terminal numbers in the box underneath were measured.)

1. Open the `android/` folder in Android Studio and run the dev app on the emulator, or attach to the running one.
2. Open **View > Tool Windows > Profiler** (in newer versions: **Profiler**, then start a task for the process `com.fitevents.dev`).
3. Open the **Memory** view. Watch the categories **Java**, **Native**, **Graphics**, **Code** and **Others**. Bitmaps from the app's image loader count as **Native**.
4. Stay on Home and note the line. Open Live updates, wait until the photos have loaded, and note the jump in **Native**.
5. Go back to Home. In the leaky version it stays high. For object-level detail use **Capture heap dump** (Java objects) or **Record native allocations**.

The same numbers without Android Studio:

```sh
adb shell dumpsys meminfo com.fitevents.dev
```

Look at `Native Heap`, `Java Heap` and `TOTAL PSS` in the **App Summary**.

Notice what Android Studio does not show well: the JS leak. Hermes keeps its heap in its own memory, so in our 30-second windows the total barely moved (see the table) while the live JS heap doubled. That is why the demo uses both tools: heap snapshots for JavaScript, the profiler for images and native code.

## 5. What we measured

Android emulator (API 35), dev build, same steps each time: four visits of about 6 seconds, then parked on Home. The JS heap is the live size after a forced `gc()`.

| | Leaky: JS heap | Fixed: JS heap | Leaky: native heap | Fixed: native heap | Leaky: total PSS | Fixed: total PSS |
|---|---|---|---|---|---|---|
| Home, fresh start | 5.1 MB | 5.1 MB | 121 MB | 121 MB | 268 MB | 263 MB |
| Just left, after 4 visits | 14.5 MB | 8.3 MB | 182 MB | 167 MB | 351 MB | 335 MB |
| About 35 s later, on Home | **27.4 MB** | **8.3 MB** | 179 MB | 158 MB | 351 MB | 321 MB |

- The leaky JS heap kept growing by about 0.4 MB per second while the screen was not visible. The fixed one stayed flat, because the cache holds at most 50 updates.
- The photo change is modest on this emulator: about 15 to 20 MB less native memory. Android's image loader already scales large images down, so expect a bigger difference on other devices and on iOS.
- In a longer session the numbers keep diverging: after 3 minutes the leaky version held 485 updates and was still counting.
- Dev builds and the emulator add noise. Read the direction, not the decimals.

## 6. The four leaks and their fixes

| Leak | Fix |
|---|---|
| `setInterval` never cleared, one more on every visit | `clearInterval` in the `useEffect` cleanup |
| `AppState.addEventListener` result thrown away, so the listener (and the whole screen) is kept alive | keep the subscription and call `subscription.remove()` in the cleanup |
| module-level `updateCache` that only grows | trim it to the latest 50 updates (`MAX_CACHED_UPDATES`) |
| photos requested at 2400 × 1600 and shown at 96 × 96 | request the size that is shown (`PixelRatio.getPixelSizeForLayoutSize`) and set `resizeMethod="resize"` |

After switching to the fixed version, repeat sections 2 to 4. The screen counts 1 per second however often you visit it, **Updates in memory** stops at 50, the heap snapshot comparison shows almost no delta, and the native line settles lower.
