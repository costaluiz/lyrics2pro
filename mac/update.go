package main

// Auto-update from the public GitHub repo costaluiz/lyrics2pro (latest.json + dist/*.zip).

import (
	"archive/zip"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"
)

const AppVersion = "1.3.0"
const repoRaw = "https://raw.githubusercontent.com/costaluiz/lyrics2pro/main/"

type relInfo struct {
	Current string `json:"current"`
	Latest  string `json:"latest"`
	Notes   string `json:"notes"`
	URL     string `json:"url"`
	Asset   string `json:"asset"`
	Newer   bool   `json:"newer"`
}

func verParts(v string) []int {
	v = strings.TrimPrefix(strings.TrimSpace(strings.ToLower(v)), "v")
	var out []int
	for _, p := range strings.Split(v, ".") {
		n, _ := strconv.Atoi(strings.TrimFunc(p, func(r rune) bool { return r < '0' || r > '9' }))
		out = append(out, n)
	}
	return out
}

func newerThan(a, b string) bool {
	pa, pb := verParts(a), verParts(b)
	for i := 0; i < len(pa) || i < len(pb); i++ {
		x, y := 0, 0
		if i < len(pa) {
			x = pa[i]
		}
		if i < len(pb) {
			y = pb[i]
		}
		if x != y {
			return x > y
		}
	}
	return false
}

// platform: "win" or "mac". Reads latest.json from the repo:
// {"version":"1.3.0","notes":"...","win":"dist/lyrics2pro-win.zip","mac-app":"dist/lyrics2pro-mac.zip"}
func checkUpdate(platform string) (relInfo, error) {
	info := relInfo{Current: AppVersion}
	c := &http.Client{Timeout: 20 * time.Second}
	req, _ := http.NewRequest("GET", repoRaw+"latest.json?t="+strconv.FormatInt(time.Now().Unix(), 10), nil)
	req.Header.Set("User-Agent", "LetraProPresenter/"+AppVersion)
	req.Header.Set("Cache-Control", "no-cache")
	resp, err := c.Do(req)
	if err != nil {
		return info, errors.New("sem conexão com o GitHub")
	}
	defer resp.Body.Close()
	if resp.StatusCode == 404 {
		return info, nil
	}
	if resp.StatusCode != 200 {
		return info, fmt.Errorf("GitHub respondeu %d", resp.StatusCode)
	}
	var m map[string]string
	if err := json.NewDecoder(resp.Body).Decode(&m); err != nil {
		return info, err
	}
	info.Latest = strings.TrimPrefix(m["version"], "v")
	info.Notes = m["notes"]
	p := m[platform+"-app"] // newer key (renamed app), falls back to the old one
	if p == "" {
		p = m[platform]
	}
	if p != "" {
		info.Asset = p[strings.LastIndex(p, "/")+1:]
		if strings.HasPrefix(p, "https://") {
			info.URL = p
		} else {
			info.URL = repoRaw + strings.TrimPrefix(p, "/")
		}
	}
	info.Newer = info.URL != "" && newerThan(info.Latest, AppVersion)
	return info, nil
}

func downloadTo(url, path string) error {
	c := &http.Client{Timeout: 10 * time.Minute}
	req, _ := http.NewRequest("GET", url, nil)
	req.Header.Set("User-Agent", "LetraProPresenter/"+AppVersion)
	resp, err := c.Do(req)
	if err != nil {
		return errors.New("não consegui baixar a atualização")
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return fmt.Errorf("download respondeu %d", resp.StatusCode)
	}
	f, err := os.Create(path)
	if err != nil {
		return err
	}
	n, err := io.Copy(f, resp.Body)
	f.Close()
	if err == nil && n < 100000 {
		err = errors.New("arquivo de atualização incompleto")
	}
	return err
}

// extract the first file in the zip whose name ends with suffix
func unzipOne(zipPath, suffix, out string) error {
	zr, err := zip.OpenReader(zipPath)
	if err != nil {
		return err
	}
	defer zr.Close()
	for _, f := range zr.File {
		if strings.HasSuffix(strings.ToLower(f.Name), suffix) && !f.FileInfo().IsDir() {
			rc, err := f.Open()
			if err != nil {
				return err
			}
			defer rc.Close()
			w, err := os.Create(out)
			if err != nil {
				return err
			}
			_, err = io.Copy(w, rc)
			w.Close()
			return err
		}
	}
	return errors.New("o zip da atualização não tem o " + suffix)
}
