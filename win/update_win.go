package main

import (
	"errors"
	"os"
	"strings"
)

func installUpdateWin() error {
	info, err := checkUpdate("-win.zip", ".exe")
	if err != nil {
		return err
	}
	if !info.Newer {
		return errors.New("nenhuma versão nova")
	}
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	tmp := exe + ".download"
	defer os.Remove(tmp)
	if err := downloadTo(info.URL, tmp); err != nil {
		return err
	}
	newExe := exe + ".new"
	os.Remove(newExe)
	if strings.HasSuffix(strings.ToLower(info.Asset), ".zip") {
		if err := unzipOne(tmp, ".exe", newExe); err != nil {
			return err
		}
	} else if err := os.Rename(tmp, newExe); err != nil {
		return err
	}
	os.Remove(exe + ".old")
	// Windows lets a running exe be renamed, not overwritten
	if err := os.Rename(exe, exe+".old"); err != nil {
		os.Remove(newExe)
		return errors.New("não consegui substituir o programa (a pasta está protegida?)")
	}
	if err := os.Rename(newExe, exe); err != nil {
		os.Rename(exe+".old", exe)
		return err
	}
	return nil
}
