package main

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

// appBundle: .../lyrics2pro.app (the server runs from Contents/Resources)
func appBundle() (string, error) {
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	exe, _ = filepath.EvalSymlinks(exe)
	app := filepath.Dir(filepath.Dir(filepath.Dir(exe)))
	if !strings.HasSuffix(app, ".app") {
		return "", errors.New("o app não está instalado como lyrics2pro.app")
	}
	return app, nil
}

func installUpdateMac() (string, error) {
	info, err := checkUpdate("mac")
	if err != nil {
		return "", err
	}
	if !info.Newer {
		return "", errors.New("nenhuma versão nova")
	}
	app, err := appBundle()
	if err != nil {
		return "", err
	}
	tmp, err := os.MkdirTemp("", "letrapro-upd")
	if err != nil {
		return "", err
	}
	defer os.RemoveAll(tmp)
	dl := filepath.Join(tmp, "download")
	if err := downloadTo(info.URL, dl); err != nil {
		return "", err
	}
	dmg := filepath.Join(tmp, "update.dmg")
	if strings.HasSuffix(strings.ToLower(info.Asset), ".zip") {
		if err := unzipOne(dl, ".dmg", dmg); err != nil {
			return "", err
		}
	} else if err := os.Rename(dl, dmg); err != nil {
		return "", err
	}
	mnt := filepath.Join(tmp, "mnt")
	os.Mkdir(mnt, 0755)
	if out, err := exec.Command("hdiutil", "attach", "-nobrowse", "-readonly", "-mountpoint", mnt, dmg).CombinedOutput(); err != nil {
		return "", errors.New("não consegui abrir o .dmg: " + strings.TrimSpace(string(out)))
	}
	defer exec.Command("hdiutil", "detach", "-force", mnt).Run()
	apps, _ := filepath.Glob(filepath.Join(mnt, "*.app"))
	if len(apps) == 0 {
		return "", errors.New("o .dmg não tem o app")
	}
	src := apps[0]
	// install under the new app's name (e.g. "Letra ProPresenter.app" -> "lyrics2pro.app")
	oldPath := app
	app = filepath.Join(filepath.Dir(app), filepath.Base(src))
	newApp, oldApp := app+".new", oldPath+".old"
	os.RemoveAll(newApp)
	os.RemoveAll(oldApp)
	if out, err := exec.Command("ditto", src, newApp).CombinedOutput(); err != nil {
		os.RemoveAll(newApp)
		return "", errors.New("não consegui copiar o app novo (a pasta Aplicativos está protegida?): " + strings.TrimSpace(string(out)))
	}
	if err := os.Rename(oldPath, oldApp); err != nil {
		os.RemoveAll(newApp)
		return "", errors.New("não consegui substituir o app: " + err.Error())
	}
	if oldPath != app {
		os.RemoveAll(app) // a stale copy with the new name
	}
	if err := os.Rename(newApp, app); err != nil {
		os.Rename(oldApp, oldPath)
		return "", err
	}
	os.RemoveAll(oldApp)
	exec.Command("xattr", "-dr", "com.apple.quarantine", app).Run()
	return filepath.Join(app, "Contents", "Resources", "letrapro-server"), nil
}

// renameOldBundle: installs made before the rename are called "Letra ProPresenter.app";
// rename to "lyrics2pro.app" on first start (the running server is not affected).
func renameOldBundle() {
	app, err := appBundle()
	if err != nil || filepath.Base(app) != "Letra ProPresenter.app" {
		return
	}
	dst := filepath.Join(filepath.Dir(app), "lyrics2pro.app")
	if _, err := os.Stat(dst); err == nil {
		return
	}
	if os.Rename(app, dst) == nil {
		exec.Command("touch", dst).Run() // refresh Finder / Launchpad
	}
}
