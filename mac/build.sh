#!/bin/bash
# Builds Chanpara.app (Apple Silicon + Intel) and Chanpara-<version>-mac.dmg. Runs on a Mac with Xcode command line tools.
set -euo pipefail
cd "$(dirname "$0")"
VERSION=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' ../version.json); BUILD=$(cat ../chanpara-build.txt)
OUT=build; APP=$OUT/Chanpara.app
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" "$OUT/obj"

# one program that runs natively on both Apple Silicon and Intel Macs
for arch in arm64 x86_64; do
  swiftc -O -target $arch-apple-macos11.0 -framework Cocoa -framework WebKit Sources/main.swift -o "$OUT/obj/Chanpara-$arch"
done
lipo -create "$OUT/obj/Chanpara-arm64" "$OUT/obj/Chanpara-x86_64" -output "$APP/Contents/MacOS/Chanpara"

sed -e "s/@VERSION@/$VERSION/" -e "s/@BUILD@/$BUILD/" Info.plist > "$APP/Contents/Info.plist"
cp ../chanpara-suite.html "$APP/Contents/Resources/index.html"
cp ../chanpara-build.txt "$APP/Contents/Resources/build.txt"

# app icon from the 1024 px picture
ICONSET=$OUT/obj/AppIcon.iconset; mkdir -p "$ICONSET"
for s in 16 32 128 256 512; do
  sips -z $s $s icon-1024.png --out "$ICONSET/icon_${s}x${s}.png" >/dev/null
  sips -z $((s*2)) $((s*2)) icon-1024.png --out "$ICONSET/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$ICONSET" -o "$APP/Contents/Resources/AppIcon.icns"

# no Apple developer account yet: sign it on this machine only, so it runs (first open: right-click → Open)
codesign --force --deep --sign - "$APP"

DMG="../Chanpara-$VERSION-mac.dmg"
mkdir -p "$OUT/dmg"; cp -R "$APP" "$OUT/dmg/"; ln -sfn /Applications "$OUT/dmg/Applications"
hdiutil create -volname "Chanpara" -srcfolder "$OUT/dmg" -ov -format UDZO "$DMG" >/dev/null
echo "built $APP and $DMG"
