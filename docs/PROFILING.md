# Profiling the Home screen (S5 demo)

A live demo with React Native DevTools. We record one scenario on Home, see which components re-render for no reason, fix it, and record again.

The scenario: type in the search box, clear it, switch the category chips, scroll the list.

## 1. Before you start

- Pick the branch for the recording. Reload the app after each checkout (`r` in the Metro terminal).

  | Branch | Home | Use |
  |---|---|---|
  | `s5-profiling-before` | `FlatList`, `EventCard` not memoised | record the baseline (sections 5 and 6) |
  | `s5-profiling-after` | `FlashList`, `EventCard` memoised, stable `onPress` | record the fix (sections 7 and 8) |

  ```sh
  git checkout s5-profiling-before
  git checkout s5-profiling-after
  ```

  This guide lives on `s5` and `s5-profiling-after`. The `before` branch is the code from before the fix, so it does not contain this file.
- Use a **dev build** on a simulator or emulator (`yarn ios:dev` or `yarn android:dev`). DevTools and the Dev Menu are disabled in release builds.
- Run the mock API (`yarn mock`) and Metro (`yarn start`). On Android also run `adb reverse tcp:3001 tcp:3001`.
- Sign in (`emilys` / `emilyspass`) and stay on the **Home** tab with the list scrolled to the top.
- Remove any bookmarks, so each recording starts from the same state.

## 2. Open React Native DevTools

- In the terminal where Metro runs, press **`j`**.
- Or open the Dev Menu and choose **Open DevTools**:
  - iOS Simulator: `Ctrl + Cmd + Z` (or Device > Shake)
  - Android emulator: `Cmd + M` (macOS) or `Ctrl + M` (Windows, Linux)
- You get a separate window with the Console, Sources, Network, Performance, Memory, Components and Profiler panels. If it shows "Debugging connection was closed", the app was reloaded or rebuilt: choose **Reconnect DevTools**.

## 3. Set up the two settings we need

1. Open the **Components** panel. Click the gear (**View Settings**) and tick **Highlight updates when components render**. Components now flash a coloured border every time they render.
2. Open the **Profiler** panel. Click its gear (**Profiler** settings) and tick **Record why each component rendered while profiling**. Without this the profiler tells you *that* a component rendered, not *why*.

## 4. Show the problem with the highlight (30 seconds)

1. Stay on the Components panel with highlighting on.
2. In the app, type `w` in the search box.
3. Every visible event card flashes, although none of them changed. Only the list needed to change.

This is the question for the class: why does a card render when its event is the same?

## 5. Record the baseline

1. Switch to the **Profiler** panel.
2. Click the blue **Start profiling** circle.
3. In the app, do exactly this, without pausing for long:
   1. Tap the search box and type `work`.
   2. Delete the four characters.
   3. Tap the **Tech talk** chip, then the **All** chip.
   4. Scroll down twice and up once.
4. Click the circle again (**Stop profiling**).

## 6. Read the recording

1. The bars at the top right are the **commits** (one per React update). Tall, yellow or orange bars are slow ones. Use the arrows or click a bar to move between commits.
2. Pick one of the tall commits right after typing.
3. Switch the view between **Flamegraph** (tree, width = time) and **Ranked** (components sorted by their own render time).
4. Click an `EventCard` in the chart. The right panel shows **Why did this render?**: `Props changed: onPress`.
5. The `event` prop did not change. Only `onPress` did, because `HomeScreen` created a new arrow function for every card on every render.

Also point out `BookmarkToggle`, `Tag`, `Image` and `Icon`: they render again only because their parent `EventCard` did.

## 7. The fix

Two changes, and they belong together.

- `EventCard` is wrapped in `React.memo`, so it renders again only when `event` or `onPress` changes.
- `HomeScreen` passes one stable `onPress` (`useCallback`). The card calls it with its own id.

`React.memo` alone would do nothing: a new `onPress` every render makes the memo compare fail every time. Show that this is why both changes belong together.

Record the same scenario again and compare.

## 8. What we measured

Measured on the iOS Simulator (iPhone 17 Pro), dev build, same scenario each time, with a profiler that reads the same React DevTools data. Dev builds are about 3× slower than production, and repeated runs vary by 10 to 15%, so read the direction, not the decimals.

| | FlatList | FlashList | FlashList + `memo` |
|---|---|---|---|
| React commits | 106 | 64 | 69 |
| Component renders recorded | 2964 | 2477 | 2115 |
| Commits of 16 ms or more | 7 | 3 | 2 |
| Commits of 16 ms or more while typing and clearing the search | 4 (17 to 25 ms) | 2 (16.6 and 17.4 ms) | 0 |
| Commits of 16 ms or more caused by scrolling | 1 (23 ms) | 0 | 0 |
| `EventCard` re-renders caused only by a new `onPress` | whenever Home re-rendered | whenever Home re-rendered | none |

- Switching from `FlatList` to `FlashList` removes the work done when scrolling (cells are recycled instead of mounted and unmounted).
- `memo` plus a stable `onPress` removes the work done on every keystroke.
- The tap on **All** still re-renders the cards that change, for example 3 + 4 cards in one run. That is correct: their `event` prop is different.

## 9. What we left alone, and why

The profiler decided this, not a rule of thumb.

- `CategoryFilter` and `FilterChip`: roughly 1 to 3 ms in total over the whole recording. Not worth a memo.
- Toggling a bookmark: the tap itself costs about 1 ms. The 26 to 38 ms commit that follows is the tab bar badge updating (`BottomTabNavigator`), which has to happen.
- `renderItem` in `FlashList`: the extra renders it causes were under 2 ms in total, so it stays an inline function.
- The existing `useMemo` around `filterEvents` stays as it was.

## 10. FlashList notes

- `@shopify/flash-list` 2.3.3. Version 2 is JS-only and New Architecture only, so there is no pod to install.
- `contentContainerStyle` accepts padding only (no `gap`, no `flexGrow`). Item spacing is a `paddingBottom` on each item.
- Because of that, the empty message sits at the top of the list instead of the vertical centre.
- Jest needs `@shopify/flash-list/jestSetup` and `@shopify/flash-list` in `transformIgnorePatterns` (already done in `jest.setup.js` and `jest.config.js`).

## 11. Before the next take

The recording changes app state. Before each take: remove the bookmark you added, clear the search box, select **All**, and scroll to the top.
