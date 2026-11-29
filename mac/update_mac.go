package main

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

// appBundle: .../Letra ProPresenter.app (the server runs from Contents/Resources)
func appBundle() (string, error) {
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	exe, _ = filepath.EvalSymlinks(exe)
	app := filepath.Dir(filepath.Dir(filepath.Dir(exe)))
	if !strings.HasSuffix(app, ".app") {
		return "", errors.New("o app não está instalado como Letra ProPresenter.app")
	}
	return app, nil
}

func installUpdateMac() (string, error) {
	info, err := checkUpdate("-dmg.zip", ".dmg")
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
	src := filepath.Join(mnt, "Letra ProPresenter.app")
	if _, err := os.Stat(src); err != nil {
		return "", errors.New("o .dmg não tem o Letra ProPresenter.app")
	}
	newApp, oldApp := app+".new", app+".old"
	os.RemoveAll(newApp)
	os.RemoveAll(oldApp)
	if out, err := exec.Command("ditto", src, newApp).CombinedOutput(); err != nil {
		os.RemoveAll(newApp)
		return "", errors.New("não consegui copiar o app novo (a pasta Aplicativos está protegida?): " + strings.TrimSpace(string(out)))
	}
	if err := os.Rename(app, oldApp); err != nil {
		os.RemoveAll(newApp)
		return "", errors.New("não consegui substituir o app: " + err.Error())
	}
	if err := os.Rename(newApp, app); err != nil {
		os.Rename(oldApp, app)
		return "", err
	}
	os.RemoveAll(oldApp)
	exec.Command("xattr", "-dr", "com.apple.quarantine", app).Run()
	return filepath.Join(app, "Contents", "Resources", "letrapro-server"), nil
}
