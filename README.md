# Letra → ProPresenter (lyrics2pro)

Turns song lyrics, PDFs, images or PowerPoint into ProPresenter 7 files (`.pro` / `.probundle`).
Web, Windows and Mac versions. Interface in Portuguese, English and Spanish.

## Download
- Windows: [dist/Letra-ProPresenter-win.zip](dist/Letra-ProPresenter-win.zip) → unzip and run `Letra-ProPresenter.exe`
- Mac (Intel): [dist/Letra-ProPresenter-dmg.zip](dist/Letra-ProPresenter-dmg.zip) → unzip, open the `.dmg`, drag the app to Applications

The desktop apps read `latest.json` when they open and offer a one-click update.

## Publishing an update
Bump `AppVersion` in `win/update.go` and `mac/update.go`, build, replace the zips in `dist/`
and set the same version in `latest.json`.

Note: the ProPresenter slide templates used by the build (`tools/tpl*.json`) are not stored here.
