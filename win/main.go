package main

import (
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"github.com/jchv/go-webview2"
)

//go:embed index.html
var page []byte

func downloadsDir() string {
	home, _ := os.UserHomeDir()
	d := filepath.Join(home, "Downloads")
	if st, err := os.Stat(d); err == nil && st.IsDir() {
		return d
	}
	return home
}

func uniquePath(dir, name string) string {
	ext := filepath.Ext(name)
	base := strings.TrimSuffix(name, ext)
	p := filepath.Join(dir, name)
	for i := 2; ; i++ {
		if _, err := os.Stat(p); os.IsNotExist(err) {
			return p
		}
		p = filepath.Join(dir, fmt.Sprintf("%s (%d)%s", base, i, ext))
	}
}

type settings struct {
	Folder string `json:"folder"`
}

var cfgDir string

func loadSettings() settings {
	var st settings
	if b, err := os.ReadFile(filepath.Join(cfgDir, "settings.json")); err == nil {
		json.Unmarshal(b, &st)
	}
	if st.Folder != "" {
		if fi, err := os.Stat(st.Folder); err != nil || !fi.IsDir() {
			st.Folder = ""
		}
	}
	if st.Folder == "" {
		st.Folder = downloadsDir()
	}
	return st
}

func saveSettings(st settings) {
	os.MkdirAll(cfgDir, 0755)
	b, _ := json.MarshalIndent(st, "", "  ")
	os.WriteFile(filepath.Join(cfgDir, "settings.json"), b, 0644)
}

// Native Windows folder picker (via PowerShell / WinForms), returns "" if cancelled.
func pickFolder(start string) string {
	start = strings.ReplaceAll(start, "'", "''")
	script := "[Console]::OutputEncoding=[Text.Encoding]::UTF8;" +
		"Add-Type -AssemblyName System.Windows.Forms;" +
		"$f=New-Object System.Windows.Forms.FolderBrowserDialog;" +
		"$f.Description='Escolha a pasta onde salvar os arquivos .pro';" +
		"$f.ShowNewFolderButton=$true;" +
		"$f.SelectedPath='" + start + "';" +
		"$o=New-Object System.Windows.Forms.Form -Property @{TopMost=$true};" +
		"if($f.ShowDialog($o) -eq 'OK'){Write-Output $f.SelectedPath}"
	cmd := exec.Command("powershell", "-NoProfile", "-STA", "-ExecutionPolicy", "Bypass", "-Command", script)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	out, err := cmd.Output()
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(out))
}

// Converts a PowerPoint file to PDF with PowerPoint (COM) or LibreOffice.
func convertToPDF(in string) (string, error) {
	dir := filepath.Dir(in)
	out := filepath.Join(dir, "out.pdf")
	var errs []string
	ps := `$ErrorActionPreference='Stop';` +
		`$pp = New-Object -ComObject PowerPoint.Application;` +
		`$p = $pp.Presentations.Open('` + strings.ReplaceAll(in, "'", "''") + `', $true, $false, $false);` +
		`$p.SaveAs('` + strings.ReplaceAll(out, "'", "''") + `', 32);` +
		`$p.Close(); if ($pp.Presentations.Count -eq 0) { $pp.Quit() }`
	cmd := exec.Command("powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	if b, err := cmd.CombinedOutput(); err == nil {
		if st, e := os.Stat(out); e == nil && st.Size() > 0 {
			return out, nil
		}
	} else {
		errs = append(errs, "PowerPoint: "+strings.TrimSpace(string(b)))
	}
	pf := os.Getenv("ProgramFiles")
	pf86 := os.Getenv("ProgramFiles(x86)")
	for _, so := range []string{filepath.Join(pf, "LibreOffice", "program", "soffice.exe"), filepath.Join(pf86, "LibreOffice", "program", "soffice.exe")} {
		if _, err := os.Stat(so); err == nil {
			c := exec.Command(so, "--headless", "--convert-to", "pdf", "--outdir", dir, in)
			c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
			b, err := c.CombinedOutput()
			p := strings.TrimSuffix(in, filepath.Ext(in)) + ".pdf"
			if err == nil {
				if st, e := os.Stat(p); e == nil && st.Size() > 0 {
					return p, nil
				}
			}
			errs = append(errs, "LibreOffice: "+strings.TrimSpace(string(b)))
		}
	}
	return "", fmt.Errorf("%s", strings.Join(errs, " | "))
}

func main() {
	// local server so the page gets a stable origin (keeps the saved draft)
	ln, err := net.Listen("tcp", "127.0.0.1:47831")
	if err != nil {
		ln, _ = net.Listen("tcp", "127.0.0.1:0")
	}
	go http.Serve(ln, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Write(page)
	}))

	if exe, err := os.Executable(); err == nil {
		os.Remove(exe + ".old") // left over from the last update
		// versions before the rename were called Letra-ProPresenter.exe
		if strings.EqualFold(filepath.Base(exe), "Letra-ProPresenter.exe") {
			dst := filepath.Join(filepath.Dir(exe), "lyrics2pro.exe")
			if _, err := os.Stat(dst); err != nil {
				os.Rename(exe, dst)
			}
		}
	}
	cfg, _ := os.UserConfigDir()
	cfgDir = filepath.Join(cfg, "LetraProPresenter")
	w := webview2.NewWithOptions(webview2.WebViewOptions{
		AutoFocus: true,
		DataPath:  filepath.Join(cfg, "LetraProPresenter"),
		WindowOptions: webview2.WindowOptions{
			Title:  "lyrics2pro",
			Width:  560,
			Height: 900,
			IconId: 1,
			Center: true,
		},
	})
	if w == nil {
		exec.Command("cmd", "/c", "start", "https://go.microsoft.com/fwlink/p/?LinkId=2124703").Start()
		return
	}
	defer w.Destroy()

	w.Bind("saveFile", func(name, b64 string) (string, error) {
		data, err := base64.StdEncoding.DecodeString(b64)
		if err != nil {
			return "", err
		}
		p := uniquePath(loadSettings().Folder, filepath.Base(name))
		if err := os.WriteFile(p, data, 0644); err != nil {
			return "", err
		}
		return p, nil
	})
	w.Bind("getFolder", func() string { return loadSettings().Folder })
	w.Bind("chooseFolder", func() bool {
		go func() {
			st := loadSettings()
			if p := pickFolder(st.Folder); p != "" {
				st.Folder = p
				saveSettings(st)
			}
			b, _ := json.Marshal(st.Folder)
			w.Dispatch(func() { w.Eval("window.onFolderChosen && window.onFolderChosen(" + string(b) + ")") })
		}()
		return true
	})
	// PowerPoint -> PDF runs in the background; the page gets the result via window.__pptxDone
	w.Bind("pptxConvertStart", func(id int, name, b64 string) bool {
		go func() {
			res, errMsg := "", ""
			data, err := base64.StdEncoding.DecodeString(b64)
			if err == nil {
				dir, _ := os.MkdirTemp("", "letrapro-pptx")
				defer os.RemoveAll(dir)
				ext := strings.ToLower(filepath.Ext(name))
				if ext == "" {
					ext = ".pptx"
				}
				in := filepath.Join(dir, "slides"+ext)
				os.WriteFile(in, data, 0644)
				var out string
				if out, err = convertToPDF(in); err == nil {
					pdf, _ := os.ReadFile(out)
					res = base64.StdEncoding.EncodeToString(pdf)
				}
			}
			if err != nil {
				errMsg = err.Error()
			}
			rb, _ := json.Marshal(res)
			eb, _ := json.Marshal(errMsg)
			w.Dispatch(func() { w.Eval(fmt.Sprintf("window.__pptxDone && window.__pptxDone(%d,%s,%s)", id, rb, eb)) })
		}()
		return true
	})
	// Planning Center calls run in the background; result comes back via window.__pcoDone
	w.Bind("pcoStart", func(id int, kind, arg string) bool {
		go func() {
			res, err := pcoCall(kind, arg)
			errMsg := ""
			if err != nil {
				errMsg = err.Error()
			}
			rb, _ := json.Marshal(res)
			eb, _ := json.Marshal(errMsg)
			w.Dispatch(func() { w.Eval(fmt.Sprintf("window.__pcoDone && window.__pcoDone(%d,%s,%s)", id, rb, eb)) })
		}()
		return true
	})
	// updates: kind "check" returns release info JSON; "install" downloads, swaps the exe and restarts
	w.Bind("updStart", func(id int, kind string) bool {
		go func() {
			var res string
			var err error
			if kind == "install" {
				err = installUpdateWin()
				res = "ok"
			} else {
				var info relInfo
				info, err = checkUpdate("win")
				b, _ := json.Marshal(info)
				res = string(b)
			}
			errMsg := ""
			if err != nil {
				errMsg = err.Error()
			}
			rb, _ := json.Marshal(res)
			eb, _ := json.Marshal(errMsg)
			w.Dispatch(func() { w.Eval(fmt.Sprintf("window.__updDone && window.__updDone(%d,%s,%s)", id, rb, eb)) })
			if kind == "install" && err == nil {
				time.Sleep(1200 * time.Millisecond)
				exe, _ := os.Executable()
				exec.Command(exe).Start()
				os.Exit(0)
			}
		}()
		return true
	})
	w.Bind("showInFolder", func(p string) {
		exec.Command("explorer", "/select,", p).Start()
	})

	// give WebView2 a moment to register the app functions before the page loads
	url := "http://" + ln.Addr().String() + "/"
	go func() {
		time.Sleep(600 * time.Millisecond)
		w.Dispatch(func() { w.Navigate(url) })
	}()
	w.Run()
}
