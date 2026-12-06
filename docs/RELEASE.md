# Releasing FIT Events

A step-by-step checklist for shipping a build. Follow it top to bottom during the S6 session. Each section says what the repo already does and what you must do by hand.

## 1. Versioning

### The rule

Every build has two numbers, and both platforms always carry the same pair.

| | Android | iOS | Example | Who sees it |
|---|---|---|---|---|
| **Version** | `versionName` | `MARKETING_VERSION` (`CFBundleShortVersionString`) | `1.4.2` | users, in the store listing |
| **Build number** | `versionCode` | `CURRENT_PROJECT_VERSION` (`CFBundleVersion`) | `17` | the stores, to tell uploads apart |

- **Version** follows semver, `MAJOR.MINOR.PATCH`:
  - `patch` for bug fixes (`1.4.2` → `1.4.3`)
  - `minor` for new features that do not break anything (`1.4.2` → `1.5.0`)
  - `major` for big or breaking changes, such as a redesign or dropping an old OS version (`1.4.2` → `2.0.0`)
- **Build number** is a plain integer that goes up by 1 for every build you upload, and never goes down or repeats.
  - Google Play rejects an upload whose `versionCode` is not higher than every earlier one.
  - App Store Connect rejects a build number that was already used for the same version. Keeping it always increasing avoids that question entirely.
  - Uploading the same version again (for example a fixed TestFlight build) needs only a new build number.
- All four environments (`dev`, `qa`, `uat`, `prod`) share the same numbers. They are separate apps in the stores, but the same numbers make it easy to tell which code a tester has.

Where the numbers live:
- `android/app/build.gradle` (`versionCode`, `versionName` in `defaultConfig`)
- `ios/FITEvents.xcodeproj/project.pbxproj` (`MARKETING_VERSION`, `CURRENT_PROJECT_VERSION`, once per build configuration)
- `package.json` (`version`, kept in step so there is one place to read it)

Never edit them by hand. Use the script, which changes all three together.

### The script

```sh
yarn version:bump          # show the current version and check both platforms agree
yarn version:bump patch    # 1.0.0 (build 1) -> 1.0.1 (build 2)
yarn version:bump minor    # 1.0.0 (build 1) -> 1.1.0 (build 2)
yarn version:bump major    # 1.0.0 (build 1) -> 2.0.0 (build 2)
yarn version:bump build    # 1.0.0 (build 1) -> 1.0.0 (build 2), same version
```

Every bump adds 1 to the build number. If Android and iOS ever disagree, the script stops and asks you to fix them by hand first.

### Checklist: cut a new version

- [ ] Start from an up-to-date `main` with a clean `git status`, and create a branch: `git checkout -b release/1.1.0`.
- [ ] Run `yarn version:bump <patch|minor|major>`.
- [ ] `git diff` shows only `android/app/build.gradle`, `project.pbxproj` and `package.json`, with the same numbers in each.
- [ ] `yarn lint && yarn typecheck && yarn test` pass.
- [ ] Commit (`git commit -am "release: 1.1.0 (build 2)"`), push the branch, open a pull request and merge it, as for every other change.
- [ ] Update `main` locally (`git checkout main && git pull`), then tag the merged commit with the version: `git tag v1.1.0`. Tags starting with `v` are what the release workflow builds from (section 5).
- [ ] Push the tag: `git push origin v1.1.0`.

## 2. Icons and splash per environment

Each environment has its own icon, so testers can tell the apps apart on one phone. Prod has the plain icon; the others carry a coloured band: **DEV** orange, **QA** blue, **UAT** purple.

### How it works

- `scripts/icons.js` draws every icon from one layout (an SVG built in code) and writes all the PNGs. Run it with `yarn icons`. The generated files are committed, so you only run it after changing the design.
- The SVG sources it draws from are written to `assets/icon/icon-<env>.svg` for reference.
- **Android:** flavor resource folders override `main`.
  - `android/app/src/main/res/mipmap-*` hold the prod icon. `android/app/src/dev|qa|uat/res/mipmap-*` hold the others.
  - Each folder has `ic_launcher.png` and `ic_launcher_round.png` (Android 7 and older) and `ic_launcher_foreground.png` (the adaptive icon, Android 8 and newer, defined once in `main/res/mipmap-anydpi-v26/`).
  - The splash on Android 12 and newer is drawn by the system from the adaptive icon, so it shows the right band automatically. Its background is `splash_background` in `main/res/values/colors.xml`, set in `values-v31/styles.xml`. Android 11 and older show no branded splash, only a blank window while the app starts.
- **iOS:** each build configuration picks its own assets.
  - Icons: `Images.xcassets/AppIcon`, `AppIcon-Dev`, `AppIcon-QA`, `AppIcon-UAT`, selected by the build setting `ASSETCATALOG_COMPILER_APPICON_NAME`.
  - Launch screen: `LaunchScreen.storyboard`, `LaunchScreen-Dev.storyboard` and so on, each showing its own `Splash-*` image on the maroon background. `Info.plist` reads the name from the build setting `LAUNCH_SCREEN_STORYBOARD`.
  - The storyboards are written by the same script, so do not edit them in Xcode; change `scripts/icons.js` and run `yarn icons` again.

### Checklist: change the icon

- [ ] Edit the layout or colours in `scripts/icons.js`.
- [ ] Run `yarn icons`.
- [ ] Check `assets/icon/icon-*.svg` and a few PNGs, then rebuild each platform.
- [ ] iOS caches icons and launch screens. If you still see the old one, delete the app from the simulator or phone and install it again.
