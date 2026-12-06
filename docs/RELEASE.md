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
