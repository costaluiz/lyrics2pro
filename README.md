# Letra → ProPresenter (lyrics2pro)

Turns song lyrics, PDFs, images or PowerPoint into ProPresenter 7 files (`.pro` / `.probundle`).
Web, Windows and Mac versions. Interface in Portuguese, English and Spanish.

## Download
Get the latest version under **Releases**:
- Windows: `Letra-ProPresenter-win.zip` → unzip and run `Letra-ProPresenter.exe`
- Mac (Intel): `Letra-ProPresenter-dmg.zip` → unzip, open the `.dmg`, drag the app to Applications

The desktop apps check this repository's latest release when they open and offer a one-click update.

## Publishing an update
Bump `AppVersion` in `win/update.go` and `mac/update.go`, build, then create a release tagged `vX.Y.Z`
with the two zips attached (names unchanged).

Note: the ProPresenter slide templates used by the build (`tools/tpl*.json`) are not stored here.
