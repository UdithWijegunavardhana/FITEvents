const { Buffer } = require('buffer');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const ANDROID_RES = env => path.join(ROOT, 'android', 'app', 'src', env, 'res');
const IOS_DIR = path.join(ROOT, 'ios', 'FITEvents');
const ASSETS = path.join(IOS_DIR, 'Images.xcassets');
const SOURCE_DIR = path.join(ROOT, 'assets', 'icon');

const MAROON = '#8A1538';
const WHITE = '#FFFFFF';
const FONT = 'Helvetica, Arial, sans-serif';

const ENVIRONMENTS = [
  { name: 'prod', androidDir: 'main', suffix: '', label: null, color: null },
  {
    name: 'dev',
    androidDir: 'dev',
    suffix: '-Dev',
    label: 'DEV',
    color: '#C2410C',
  },
  {
    name: 'qa',
    androidDir: 'qa',
    suffix: '-QA',
    label: 'QA',
    color: '#1D4ED8',
  },
  {
    name: 'uat',
    androidDir: 'uat',
    suffix: '-UAT',
    label: 'UAT',
    color: '#7E22CE',
  },
];

const ANDROID_DENSITIES = {
  mdpi: 1,
  hdpi: 1.5,
  xhdpi: 2,
  xxhdpi: 3,
  xxxhdpi: 4,
};

const LAUNCHER_DP = 48;
const FOREGROUND_DP = 108;
const IOS_ICON_PX = 1024;
const SPLASH_PT = 200;
const FULL_ICON_SCALE = 1.4;

function glyph(offsetY) {
  return `
    <g transform="translate(0 ${offsetY})">
      <rect x="44" y="34" width="4" height="8" rx="2" fill="${WHITE}"/>
      <rect x="60" y="34" width="4" height="8" rx="2" fill="${WHITE}"/>
      <rect x="37" y="38" width="34" height="28" rx="5" fill="${WHITE}"/>
      <rect x="37" y="46" width="34" height="2" fill="${MAROON}"/>
      <text x="54" y="61" font-family="${FONT}" font-size="12" font-weight="bold"
        text-anchor="middle" fill="${MAROON}">FIT</text>
    </g>`;
}

function band(env) {
  return `
    <rect x="-40" y="61" width="188" height="14" fill="${env.color}"/>
    <text x="54" y="71.5" font-family="${FONT}" font-size="10" font-weight="bold"
      letter-spacing="1" text-anchor="middle" fill="${WHITE}">${env.label}</text>`;
}

function content(env) {
  return env.label ? `${glyph(-8)}${band(env)}` : glyph(4);
}

function svg({ env, shape, scale = 1 }) {
  const backgrounds = {
    none: '',
    square: `<rect width="108" height="108" fill="${MAROON}"/>`,
    rounded: `<rect x="4" y="4" width="100" height="100" rx="18" fill="${MAROON}"/>`,
    circle: `<circle cx="54" cy="54" r="50" fill="${MAROON}"/>`,
  };
  const clips = {
    none: '',
    square: '',
    rounded:
      '<clipPath id="shape"><rect x="4" y="4" width="100" height="100" rx="18"/></clipPath>',
    circle: '<clipPath id="shape"><circle cx="54" cy="54" r="50"/></clipPath>',
  };
  const clipped = clips[shape] ? ' clip-path="url(#shape)"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">
  <defs>${clips[shape]}</defs>
  ${backgrounds[shape]}
  <g${clipped}>
    <g transform="translate(54 54) scale(${scale}) translate(-54 -54)">${content(
    env,
  )}
    </g>
  </g>
</svg>
`;
}

async function writePng(file, svgText, size, { opaque = false } = {}) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let image = sharp(Buffer.from(svgText), {
    density: 72 * (size / 108) * 4,
  }).resize(size, size);
  if (opaque) {
    image = image.flatten({ background: MAROON });
  }
  await image.png().toFile(file);
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

async function writeAndroid(env) {
  for (const [density, factor] of Object.entries(ANDROID_DENSITIES)) {
    const dir = path.join(ANDROID_RES(env.androidDir), `mipmap-${density}`);
    const launcher = Math.round(LAUNCHER_DP * factor);
    const foreground = Math.round(FOREGROUND_DP * factor);
    await writePng(
      path.join(dir, 'ic_launcher.png'),
      svg({ env, shape: 'rounded', scale: FULL_ICON_SCALE }),
      launcher,
    );
    await writePng(
      path.join(dir, 'ic_launcher_round.png'),
      svg({ env, shape: 'circle', scale: FULL_ICON_SCALE }),
      launcher,
    );
    await writePng(
      path.join(dir, 'ic_launcher_foreground.png'),
      svg({ env, shape: 'none' }),
      foreground,
    );
  }
}

async function writeIosIcon(env) {
  const dir = path.join(ASSETS, `AppIcon${env.suffix}.appiconset`);
  await writePng(
    path.join(dir, 'icon.png'),
    svg({ env, shape: 'square', scale: FULL_ICON_SCALE }),
    IOS_ICON_PX,
    { opaque: true },
  );
  writeJson(path.join(dir, 'Contents.json'), {
    images: [
      {
        filename: 'icon.png',
        idiom: 'universal',
        platform: 'ios',
        size: '1024x1024',
      },
    ],
    info: { author: 'xcode', version: 1 },
  });
}

async function writeIosSplash(env) {
  const dir = path.join(ASSETS, `Splash${env.suffix}.imageset`);
  const images = [];
  for (const scale of [1, 2, 3]) {
    const filename = scale === 1 ? 'splash.png' : `splash@${scale}x.png`;
    await writePng(
      path.join(dir, filename),
      svg({ env, shape: 'none' }),
      SPLASH_PT * scale,
    );
    images.push({ filename, idiom: 'universal', scale: `${scale}x` });
  }
  writeJson(path.join(dir, 'Contents.json'), {
    images,
    info: { author: 'xcode', version: 1 },
  });
}

function writeLaunchScreen(env) {
  const storyboard = `<?xml version="1.0" encoding="UTF-8"?>
<document type="com.apple.InterfaceBuilder3.CocoaTouch.Storyboard.XIB" version="3.0" toolsVersion="23504" targetRuntime="iOS.CocoaTouch" propertyAccessControl="none" useAutolayout="YES" launchScreen="YES" useTraitCollections="YES" useSafeAreas="YES" colorMatched="YES" initialViewController="01J-lp-oVM">
    <device id="retina6_12" orientation="portrait" appearance="light"/>
    <dependencies>
        <deployment identifier="iOS"/>
        <plugIn identifier="com.apple.InterfaceBuilder.IBCocoaTouchPlugin" version="23506"/>
        <capability name="Safe area layout guides" minToolsVersion="9.0"/>
        <capability name="documents saved in the Xcode 8 format" minToolsVersion="8.0"/>
    </dependencies>
    <scenes>
        <scene sceneID="EHf-IW-A2E">
            <objects>
                <viewController id="01J-lp-oVM" sceneMemberID="viewController">
                    <view key="view" contentMode="scaleToFill" id="Ze5-6b-2t3">
                        <rect key="frame" x="0.0" y="0.0" width="393" height="852"/>
                        <autoresizingMask key="autoresizingMask" widthSizable="YES" heightSizable="YES"/>
                        <subviews>
                            <imageView clipsSubviews="YES" userInteractionEnabled="NO" contentMode="scaleAspectFit" image="Splash${env.suffix}" translatesAutoresizingMaskIntoConstraints="NO" id="Spl-sh-Img">
                                <rect key="frame" x="96.5" y="326" width="200" height="200"/>
                                <constraints>
                                    <constraint firstAttribute="width" constant="200" id="Spl-sh-W00"/>
                                    <constraint firstAttribute="height" constant="200" id="Spl-sh-H00"/>
                                </constraints>
                            </imageView>
                        </subviews>
                        <viewLayoutGuide key="safeArea" id="Bcu-3y-fUS"/>
                        <color key="backgroundColor" red="0.5412" green="0.0824" blue="0.2196" alpha="1" colorSpace="custom" customColorSpace="sRGB"/>
                        <constraints>
                            <constraint firstItem="Spl-sh-Img" firstAttribute="centerX" secondItem="Ze5-6b-2t3" secondAttribute="centerX" id="Spl-sh-CX0"/>
                            <constraint firstItem="Spl-sh-Img" firstAttribute="centerY" secondItem="Ze5-6b-2t3" secondAttribute="centerY" id="Spl-sh-CY0"/>
                        </constraints>
                    </view>
                </viewController>
                <placeholder placeholderIdentifier="IBFirstResponder" id="iYj-Kq-Ea1" userLabel="First Responder" sceneMemberID="firstResponder"/>
            </objects>
            <point key="canvasLocation" x="52" y="375"/>
        </scene>
    </scenes>
    <resources>
        <image name="Splash${env.suffix}" width="200" height="200"/>
    </resources>
</document>
`;
  fs.writeFileSync(
    path.join(IOS_DIR, `LaunchScreen${env.suffix}.storyboard`),
    storyboard,
  );
}

function writeSource(env) {
  fs.mkdirSync(SOURCE_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(SOURCE_DIR, `icon-${env.name}.svg`),
    svg({ env, shape: 'square', scale: FULL_ICON_SCALE }),
  );
}

async function main() {
  for (const env of ENVIRONMENTS) {
    writeSource(env);
    await writeAndroid(env);
    await writeIosIcon(env);
    await writeIosSplash(env);
    writeLaunchScreen(env);
    console.log(`Icons and splash written for ${env.name}`);
  }
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
