# Letra → ProPresenter (lyrics2pro)

Turns song lyrics, PDFs, images or PowerPoint into ProPresenter 7 files (`.pro` / `.probundle`).
Web, Windows and Mac versions. Interface in Portuguese, English and Spanish.

## Screenshots

| Paste lyrics | Automatic split | Group menu | Images → .probundle |
|---|---|---|---|
| ![Lyrics](docs/lyrics.png) | ![Preview](docs/preview.png) | ![Groups](docs/groups.png) | ![Images](docs/images.png) |

**Features:** paste lyrics or import a PDF (chords removed automatically) · automatic verse/chorus/bridge split ·
right-click to set ProPresenter groups (Verse 1, Chorus, Bridge…) · edit, split and delete slides ·
Planning Center integration (read songs from the service plan, send the .pro back) ·
photos, PDF or PowerPoint → `.probundle` in 16:9 ·
export to **EasyWorship** (`.txt`, also Proclaim/MediaShout) and **OpenLP / FreeShow** (OpenLyrics `.xml`) · PT / EN / ES interface · auto-update.

Web version (phone): https://claude.ai/artifact/Y8dv5oZAh8TZxGrT2uqLG3

## Download
- Windows: [dist/Letra-ProPresenter-win.zip](dist/Letra-ProPresenter-win.zip) → unzip and run `Letra-ProPresenter.exe`
- Mac (Intel): [dist/Letra-ProPresenter-dmg.zip](dist/Letra-ProPresenter-dmg.zip) → unzip, open the `.dmg`, drag the app to Applications

The desktop apps read `latest.json` when they open and offer a one-click update.

## Publishing an update
Bump `AppVersion` in `win/update.go` and `mac/update.go`, build, replace the zips in `dist/`
and set the same version in `latest.json`.

Note: the ProPresenter slide templates used by the build (`tools/tpl*.json`) are not stored here.
