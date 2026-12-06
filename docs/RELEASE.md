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

## 3. Android release build

### What the repo already meets

- **Target API.** Google Play requires new apps and updates to target Android 16 (API level 36) from 31 August 2026. The app sets `targetSdkVersion = 36` (and `compileSdkVersion = 37`) in `android/build.gradle`. Google raises this every year, so check the [target API requirements](https://developer.android.com/google/play/requirements/target-sdk) before each session.
- **16 KB page size.** Apps that target Android 15 or newer and ship native code must support 16 KB memory pages on 64-bit devices ([details](https://developer.android.com/guide/practices/page-sizes)). React Native 0.87 and our native modules already do. In a checked `prodRelease` APK, all 64-bit `.so` files use 16 KB segment alignment and `zipalign -c -P 16` passes. To check it yourself after adding a native library:

  ```sh
  cd android
  BT=~/Library/Android/sdk/build-tools/37.0.0
  $BT/zipalign -c -P 16 -v 4 app/build/outputs/apk/prod/release/app-prod-release.apk | tail -1
  ```

  `Verification successful` means the libraries are stored aligned. Android Studio's **Build > Analyze APK** also shows an alignment warning per library, and Play Console checks it on upload.
- **Signing.** `android/app/build.gradle` reads `android/keystore.properties`. That file and every `*.keystore` / `*.jks` file are in `.gitignore`.

### Two keys, and which one you keep

Google Play signs the app that users install with the **app signing key**, which Google keeps (Play App Signing, the default for new apps). You sign what you upload with your own **upload key**. If you lose the upload key, you can ask Google to reset it in Play Console; you cannot lose the app signing key, because you never hold it.

### Checklist: create the upload keystore (once)

- [ ] Create it outside the repo, for example in `~/keystores/`:

  ```sh
  mkdir -p ~/keystores
  keytool -genkeypair -v -storetype PKCS12 \
    -keystore ~/keystores/fitevents-upload.jks \
    -alias upload -keyalg RSA -keysize 2048 -validity 10000
  ```

  `keytool` asks for a password and your name and organisation. Use the same password for the store and the key.
- [ ] Save the keystore file and the password in your password manager. Without them you cannot publish an update until Google resets the key.
- [ ] Copy the template and fill it in. Use an absolute path, because a relative `storeFile` is read from `android/app/`:

  ```sh
  cp android/keystore.properties.example android/keystore.properties
  ```

  ```properties
  storeFile=/Users/<you>/keystores/fitevents-upload.jks
  storePassword=<your password>
  keyAlias=upload
  keyPassword=<your password>
  ```

- [ ] `git status` must not list `keystore.properties` or the `.jks` file.

### Checklist: build the release

- [ ] `yarn lint && yarn typecheck && yarn test` pass.
- [ ] Build the Play bundle and, for installing by hand, the APK:

  ```sh
  cd android
  ./gradlew bundleProdRelease     # app/build/outputs/bundle/prodRelease/app-prod-release.aab
  ./gradlew assembleProdRelease   # app/build/outputs/apk/prod/release/app-prod-release.apk
  ```

- [ ] Check that it is signed with your upload key, not the debug key:

  ```sh
  jarsigner -verify -verbose:summary app/build/outputs/bundle/prodRelease/app-prod-release.aab | grep CN=
  ```

  It must show your name, not `CN=Android Debug`. Without `keystore.properties`, release builds fall back to the debug key so that `yarn android --mode prodRelease` still works on a laptop, and Play rejects a bundle signed that way.
- [ ] Optional: install the APK on a device with `adb install app/build/outputs/apk/prod/release/app-prod-release.apk`. It talks to the API in `.env.prod`.

The APK is large (about 100 MB) because it carries native libraries for four CPU types. Play builds a smaller APK for each device from the bundle, so users download far less.

## 4. iOS release build

### What the repo already does

- **Scheme.** `FITEvents-Prod` (shared, in `ios/FITEvents.xcodeproj/xcshareddata/xcschemes/`) runs `Debug-Prod` and archives `Release-Prod`. `Release-Prod` builds `com.fitevents` with the plain icon, version and build number from section 1, and the API URLs from `.env.prod`.
- **JavaScript.** A release build bundles the JavaScript and compiles it to Hermes bytecode inside the app, so it does not need Metro.
- **Export compliance.** `Info.plist` sets `ITSAppUsesNonExemptEncryption` to `false`. The app only uses the encryption built into iOS (HTTPS), so App Store Connect stops asking the export compliance question for every build.
- **Not in the repo: signing.** The project has no team and no certificates. Each developer signs with their own Apple account, set once in Xcode as below.

### Checklist: accounts (once)

- [ ] Join the [Apple Developer Program](https://developer.apple.com/programs/) (paid, yearly). A free Apple ID can run the app on your own phone but cannot upload to TestFlight or the App Store.
- [ ] In Xcode, **Settings > Accounts**, add that Apple ID.
- [ ] In [App Store Connect](https://appstoreconnect.apple.com), **Apps > + > New App**: platform iOS, name `FIT Events`, bundle ID `com.fitevents` (it appears in the list after the first Xcode signing step below), SKU `fitevents`. Do the same later for `com.fitevents.uat` if testers need UAT builds on TestFlight.

### Checklist: signing in Xcode (once per machine)

- [ ] Make sure `.env.prod` exists in the repo root (copy `.env.example` and set the prod URLs). The build reads it.
- [ ] `cd ios && bundle exec pod install`, then open `ios/FITEvents.xcworkspace` (the workspace, not the `.xcodeproj`).
- [ ] Select the **FITEvents** project, the **FITEvents** target, then the **Signing & Capabilities** tab, and keep the **All** filter selected so the change applies to every configuration.
- [ ] Tick **Automatically manage signing** and pick your **Team**. Xcode registers the bundle IDs and creates the certificate and profiles.
- [ ] Switch the filter to **Release-Prod** and check that the bundle identifier is `com.fitevents` and that there is no red error.
- [ ] Xcode writes your team ID (`DEVELOPMENT_TEAM`) into `project.pbxproj`. A team ID is not a secret, so commit it if everyone on the project uses the same team, otherwise leave it uncommitted.

### Checklist: archive and upload

- [ ] Bump the version (section 1). App Store Connect refuses a build number it has already seen.
- [ ] In Xcode, choose the scheme **FITEvents-Prod** and the destination **Any iOS Device (arm64)**.
- [ ] **Product > Archive.** When it finishes, the Organizer opens with the new archive.
- [ ] **Distribute App > App Store Connect > Upload**. Keep the default options (automatic signing, upload symbols).
- [ ] After processing (usually 5 to 30 minutes), the build appears in App Store Connect under **TestFlight**. Add it to an internal testing group.

The same archive from the terminal, for checking that the project builds before you open Xcode:

```sh
cd ios
xcodebuild -workspace FITEvents.xcworkspace -scheme FITEvents-Prod \
  -configuration Release-Prod -destination generic/platform=iOS \
  -archivePath build/FITEvents-Prod.xcarchive archive \
  -allowProvisioningUpdates
```

Without a team set up it fails at signing. Add `CODE_SIGNING_ALLOWED=NO` to check only that it compiles; such an archive cannot be uploaded. Section 6 uploads from the terminal with Fastlane.

## 5. GitHub Actions

### What the repo already does

- **`.github/workflows/ci.yml`** runs `yarn lint`, `yarn typecheck` and `yarn test` on every pull request and every push to `main`. It needs no secrets.
- **`.github/workflows/release.yml`** runs when you push a tag that starts with `v` (section 1). It:
  1. stops at once if any secret below is missing, so it can never fall back to the debug key;
  2. stops if the tag does not match the version in `package.json` (tag `v1.1.0` needs version `1.1.0`);
  3. runs lint, typecheck and tests;
  4. writes the keystore, `android/keystore.properties` and `.env.prod` from the secrets, only on the build machine;
  5. runs `./gradlew bundleProdRelease`;
  6. fails if the bundle is signed with the debug key;
  7. uploads `app-prod-release.aab` as an artifact named `fitevents-v1.1.0-aab`, kept for 30 days.

### The secrets

Create each one in GitHub under **Settings > Secrets and variables > Actions > New repository secret**.

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | The upload keystore from section 3, as one line of base64 (command below) |
| `ANDROID_KEYSTORE_PASSWORD` | The keystore password |
| `ANDROID_KEY_ALIAS` | The key alias, `upload` if you followed section 3 |
| `ANDROID_KEY_PASSWORD` | The key password (the same as the keystore password if you followed section 3) |
| `ENV_PROD` | The whole content of your `.env.prod`, pasted as several lines |

### Checklist: set up (once)

- [ ] Turn the keystore into base64 and copy it to the clipboard (macOS):

  ```sh
  base64 -i ~/keystores/fitevents-upload.jks | pbcopy
  ```

  On Windows (PowerShell): `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\keystores\fitevents-upload.jks")) | Set-Clipboard`.
- [ ] Create the five secrets above. GitHub never shows a secret again after you save it, and hides it in the logs.
- [ ] Optional: under **Settings > Branches**, add a rule for `main` that requires the **Lint, typecheck and test** check to pass before merging.

### Checklist: release a build

- [ ] Cut the version and push the tag (section 1, last two steps).
- [ ] Open the **Actions** tab and follow the **Release** run (about 15 to 20 minutes).
- [ ] When it is green, download `fitevents-v1.1.0-aab` from the run's **Artifacts** and unzip it. Upload the `.aab` to Play Console by hand, or let Fastlane do it (section 6).
- [ ] If the run fails on a missing secret or a tag that does not match, fix that, delete the tag (`git push --delete origin v1.1.0 && git tag -d v1.1.0`), and tag again.

## 6. Fastlane: upload to testers

[Fastlane](https://docs.fastlane.tools) uploads a build to the stores from the terminal. The repo has two lanes, both for the prod app:

| Command | What it does |
|---|---|
| `fastlane android beta` | Builds `bundleProdRelease` and uploads it to the Play **internal testing** track |
| `fastlane android beta aab:<path>` | Uploads an AAB you already have, such as the one from the release workflow (section 5), without building |
| `fastlane ios beta` | Archives `FITEvents-Prod` (`Release-Prod`) and uploads it to **TestFlight** |

The lanes live in `fastlane/Fastfile`. They read every secret from environment variables and stop with a clear message if one is missing. The Android lane also stops if `android/keystore.properties` is missing, so it never uploads a debug-signed build. Neither lane changes the version: bump it first (section 1).

### Checklist: install Fastlane (once)

Fastlane needs Ruby 3.2 or newer. It has its own `fastlane/Gemfile` (fastlane `2.242.0`), so the Ruby that CocoaPods uses (root `Gemfile`) does not change.

- [ ] Install Ruby 3.2 or newer:
  - macOS: `brew install ruby`, then put it first on your `PATH`: `echo 'export PATH="/opt/homebrew/opt/ruby/bin:$PATH"' >> ~/.zshrc` and open a new terminal. `ruby -v` must show 3.2 or newer.
  - Windows: install Ruby+Devkit 3.4 from [RubyInstaller](https://rubyinstaller.org). Only the Android lane works on Windows.
- [ ] From the repo root, tell Bundler to use the Fastlane Gemfile and install it:

  ```sh
  export BUNDLE_GEMFILE=fastlane/Gemfile      # Windows PowerShell: $env:BUNDLE_GEMFILE="fastlane/Gemfile"
  bundle install
  bundle exec fastlane lanes                  # lists android beta and ios beta
  ```

  Every `bundle exec fastlane` command below expects `BUNDLE_GEMFILE` to be set in the same terminal.

### Checklist: Play Console access for Android (once)

- [ ] The app `com.fitevents` exists in Play Console (section 3), and you uploaded the **first** bundle by hand: **Test and release > Testing > Internal testing > Create new release**. Google's API cannot create the very first release of an app.
- [ ] In [Google Cloud Console](https://console.cloud.google.com), create a project (or use one), enable the **Google Play Android Developer API**, create a **service account**, and under **Keys > Add key > JSON** download its key. Keep it next to your keystore, for example `~/keystores/play-service-account.json`, never in the repo.
- [ ] In Play Console, **Users and permissions > Invite new users**: enter the service account's email address, give it access to FIT Events with **Release to testing tracks**, and send the invitation.

### Checklist: App Store Connect access for iOS (once)

- [ ] Signing works in Xcode and you archived once by hand (section 4).
- [ ] In App Store Connect, **Users and Access > Integrations > App Store Connect API > Team Keys**, generate a key with the **App Manager** role. Note the **Key ID** and the **Issuer ID**, and download the `.p8` file. It can be downloaded only once, so keep it next to your keystore.

### The environment variables

| Variable | Lane | Value |
|---|---|---|
| `PLAY_SERVICE_ACCOUNT_JSON` | android | The content of the service account JSON key |
| `PLAY_RELEASE_STATUS` | android, optional | `completed` (default). Use `draft` while the app has never been published; Play refuses `completed` for a draft app. |
| `APP_STORE_CONNECT_API_KEY_ID` | ios | The Key ID |
| `APP_STORE_CONNECT_API_ISSUER_ID` | ios | The Issuer ID |
| `APP_STORE_CONNECT_API_KEY_CONTENT` | ios | The `.p8` file as base64 |

Set them in the terminal you release from, reading the files instead of pasting secrets:

```sh
export PLAY_SERVICE_ACCOUNT_JSON="$(cat ~/keystores/play-service-account.json)"
export PLAY_RELEASE_STATUS=draft

export APP_STORE_CONNECT_API_KEY_ID=ABC123DEFG
export APP_STORE_CONNECT_API_ISSUER_ID=00000000-0000-0000-0000-000000000000
export APP_STORE_CONNECT_API_KEY_CONTENT="$(base64 -i ~/keystores/AuthKey_ABC123DEFG.p8)"
```

Do not put them in a file inside the repo. Closing the terminal forgets them.

### Checklist: send a build to testers

- [ ] Bump the version (section 1) and make sure `git status` is clean.
- [ ] Android:

  ```sh
  bundle exec fastlane android beta
  ```

  Or, with the AAB from the release workflow: `bundle exec fastlane android beta aab:~/Downloads/app-prod-release.aab`.
  - [ ] In Play Console, **Internal testing** shows the new version. If you uploaded it as `draft`, open the release and roll it out.
  - [ ] Add testers' Google accounts under **Internal testing > Testers** and send them the opt-in link.
- [ ] iOS (macOS only):

  ```sh
  bundle exec fastlane ios beta
  ```

  - [ ] The build appears in App Store Connect under **TestFlight** after processing (5 to 30 minutes). Add it to an internal testing group.
