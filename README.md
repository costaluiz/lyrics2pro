<img src="docs/icon.png" width="96" align="right">

# lyrics2pro

Turns song lyrics, PDFs, images or PowerPoint into ProPresenter 7 files (`.pro` / `.probundle`), plus EasyWorship and OpenLP/FreeShow files.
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

Web version (any browser, installable on the phone): https://costaluiz.github.io/lyrics2pro/

## Download
- Windows: **[⬇ Download for Windows](https://github.com/costaluiz/lyrics2pro/raw/main/dist/lyrics2pro-win.zip)** → unzip and run `lyrics2pro.exe`
- Android: **[⬇ Download for Android](https://github.com/costaluiz/lyrics2pro/raw/main/dist/lyrics2pro.apk)** → open it on the phone and allow the install (adds Planning Center, saving and sharing files)
- Mac (Intel): **[⬇ Download for Mac](https://github.com/costaluiz/lyrics2pro/raw/main/dist/lyrics2pro-mac.zip)** → unzip, open the `.dmg`, drag `lyrics2pro` to Applications

The desktop and Android apps read `latest.json` when they open and offer a one-click update.

## Publishing an update
Bump `AppVersion` in `win/update.go` and `mac/update.go`, build, replace the zips in `dist/` (`Letra-ProPresenter-*.zip` stay for installs made before the rename)
and set the same version in `latest.json`.

Note: the ProPresenter slide templates used by the build (`tools/tpl*.json`) are not stored here.
