package main

import (
	"bytes"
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
	"sync/atomic"
	"time"
)

//go:embed index.html
var page []byte

const addr = "127.0.0.1:47832"

// Bridge so the shared page can save files, pick folders and reveal them in Finder.
const bridge = `<script>
(function(){
  const post=(u,b)=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b||{})}).then(async r=>{const t=await r.text();if(!r.ok)throw new Error(t);return t;});
  window.getFolder=()=>fetch('/api/folder').then(r=>r.text());
  window.chooseFolder=()=>post('/api/choose').then(f=>{window.onFolderChosen&&window.onFolderChosen(f);return true;});
  window.saveFile=(name,b64)=>post('/api/save',{name,data:b64}).catch(e=>{throw new Error(/fetch|network|load/i.test(e.message)?'o app foi fechado — abra o Letra ProPresenter de novo':e.message)});
  window.showInFolder=p=>post('/api/reveal',{path:p});
  window.pptxToPdf=(name,b64)=>post('/api/pptx2pdf',{name,data:b64});
  window.pcoCall=(kind,arg)=>post('/api/pco',{kind,arg:arg||''});
  window.updCall=kind=>post('/api/update',{kind});
  setInterval(()=>fetch('/api/ping').catch(()=>{}),4000);
})();
</script>`

type settings struct {
	Folder string `json:"folder"`
}

var cfgDir string
var lastPing atomic.Int64

func home() string { h, _ := os.UserHomeDir(); return h }

func defaultFolder() string {
	d := filepath.Join(home(), "Downloads")
	if st, err := os.Stat(d); err == nil && st.IsDir() {
		return d
	}
	return home()
}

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
		st.Folder = defaultFolder()
	}
	return st
}

func saveSettings(st settings) {
	os.MkdirAll(cfgDir, 0755)
	b, _ := json.MarshalIndent(st, "", "  ")
	os.WriteFile(filepath.Join(cfgDir, "settings.json"), b, 0644)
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

func pickFolder(start string) string {
	esc := strings.ReplaceAll(strings.ReplaceAll(start, `\`, `\\`), `"`, `\"`)
	script := `try
  set f to choose folder with prompt "Escolha a pasta onde salvar os arquivos .pro" default location (POSIX file "` + esc + `")
  return POSIX path of f
on error
  return ""
end try`
	out, err := exec.Command("osascript", "-e", `tell application "System Events" to activate`, "-e", script).Output()
	if err != nil {
		out, _ = exec.Command("osascript", "-e", script).Output()
	}
	p := strings.TrimSpace(string(out))
	if len(p) > 1 {
		p = strings.TrimSuffix(p, "/")
	}
	return p
}

// Converts a PowerPoint/Keynote file to PDF using whatever is installed: Keynote, PowerPoint, LibreOffice.
func convertToPDF(in string) (string, error) {
	dir := filepath.Dir(in)
	out := filepath.Join(dir, "out.pdf")
	esc := func(p string) string { return strings.ReplaceAll(strings.ReplaceAll(p, `\`, `\\`), `"`, `\"`) }
	var errs []string
	if _, err := os.Stat("/Applications/Keynote.app"); err == nil {
		script := `tell application "Keynote"
	set theDoc to open (POSIX file "` + esc(in) + `")
	delay 1
	export theDoc to (POSIX file "` + esc(out) + `") as PDF with properties {PDF image quality:Best}
	close theDoc saving no
end tell`
		if b, err := exec.Command("osascript", "-e", script).CombinedOutput(); err == nil {
			if st, e := os.Stat(out); e == nil && st.Size() > 0 {
				return out, nil
			}
		} else {
			errs = append(errs, "Keynote: "+strings.TrimSpace(string(b)))
		}
	}
	if _, err := os.Stat("/Applications/Microsoft PowerPoint.app"); err == nil {
		script := `tell application "Microsoft PowerPoint"
	open (POSIX file "` + esc(in) + `")
	delay 1
	save active presentation in (POSIX file "` + esc(out) + `") as save as PDF
	close active presentation saving no
end tell`
		if b, err := exec.Command("osascript", "-e", script).CombinedOutput(); err == nil {
			if st, e := os.Stat(out); e == nil && st.Size() > 0 {
				return out, nil
			}
		} else {
			errs = append(errs, "PowerPoint: "+strings.TrimSpace(string(b)))
		}
	}
	for _, so := range []string{"/Applications/LibreOffice.app/Contents/MacOS/soffice", "/opt/homebrew/bin/soffice", "/usr/local/bin/soffice"} {
		if _, err := os.Stat(so); err == nil {
			b, err := exec.Command(so, "--headless", "--convert-to", "pdf", "--outdir", dir, in).CombinedOutput()
			p := strings.TrimSuffix(in, filepath.Ext(in)) + ".pdf"
			if err == nil {
				if st, e := os.Stat(p); e == nil && st.Size() > 0 {
					return p, nil
				}
			}
			errs = append(errs, "LibreOffice: "+strings.TrimSpace(string(b)))
		}
	}
	if len(errs) == 0 {
		return "", fmt.Errorf("nenhum programa para abrir PowerPoint encontrado (Keynote, PowerPoint ou LibreOffice)")
	}
	return "", fmt.Errorf("%s", strings.Join(errs, " | "))
}

func main() {
	cfgDir = filepath.Join(home(), "Library", "Application Support", "LetraProPresenter")

	ln, err := net.Listen("tcp", addr)
	if err != nil {
		return // already running
	}

	html := bytes.Replace(page, []byte("<head>"), []byte("<head>"+bridge), 1)
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Write(html)
	})
	mux.HandleFunc("/api/ping", func(w http.ResponseWriter, r *http.Request) {
		lastPing.Store(time.Now().Unix())
	})
	mux.HandleFunc("/api/folder", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte(loadSettings().Folder))
	})
	mux.HandleFunc("/api/choose", func(w http.ResponseWriter, r *http.Request) {
		st := loadSettings()
		if p := pickFolder(st.Folder); p != "" {
			st.Folder = p
			saveSettings(st)
		}
		w.Write([]byte(st.Folder))
	})
	mux.HandleFunc("/api/save", func(w http.ResponseWriter, r *http.Request) {
		var req struct{ Name, Data string }
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), 400)
			return
		}
		data, err := base64.StdEncoding.DecodeString(req.Data)
		if err != nil {
			http.Error(w, err.Error(), 400)
			return
		}
		p := uniquePath(loadSettings().Folder, filepath.Base(req.Name))
		if err := os.WriteFile(p, data, 0644); err != nil {
			http.Error(w, err.Error(), 500)
			return
		}
		w.Write([]byte(p))
	})
	mux.HandleFunc("/api/pptx2pdf", func(w http.ResponseWriter, r *http.Request) {
		var req struct{ Name, Data string }
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), 400)
			return
		}
		data, err := base64.StdEncoding.DecodeString(req.Data)
		if err != nil {
			http.Error(w, err.Error(), 400)
			return
		}
		// a folder Keynote/PowerPoint (sandboxed apps) are normally allowed to read and write
		base := filepath.Join(home(), "Downloads")
		if st, e := os.Stat(base); e != nil || !st.IsDir() {
			base = ""
		}
		dir, err0 := os.MkdirTemp(base, "LetraProPresenter-temp-")
		if err0 != nil {
			dir, _ = os.MkdirTemp("", "letrapro-pptx")
		}
		defer os.RemoveAll(dir)
		ext := strings.ToLower(filepath.Ext(req.Name))
		if ext == "" {
			ext = ".pptx"
		}
		in := filepath.Join(dir, "slides"+ext)
		os.WriteFile(in, data, 0644)
		out, err := convertToPDF(in)
		if err != nil {
			http.Error(w, err.Error(), 500)
			return
		}
		pdf, _ := os.ReadFile(out)
		w.Write([]byte(base64.StdEncoding.EncodeToString(pdf)))
	})
	mux.HandleFunc("/api/pco", func(w http.ResponseWriter, r *http.Request) {
		var req struct{ Kind, Arg string }
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), 400)
			return
		}
		res, err := pcoCall(req.Kind, req.Arg)
		if err != nil {
			http.Error(w, err.Error(), 500)
			return
		}
		w.Write([]byte(res))
	})
	mux.HandleFunc("/api/update", func(w http.ResponseWriter, r *http.Request) {
		var req struct{ Kind string }
		json.NewDecoder(r.Body).Decode(&req)
		if req.Kind != "install" {
			info, err := checkUpdate("-dmg.zip", ".dmg")
			if err != nil {
				http.Error(w, err.Error(), 500)
				return
			}
			json.NewEncoder(w).Encode(info)
			return
		}
		server, err := installUpdateMac()
		if err != nil {
			http.Error(w, err.Error(), 500)
			return
		}
		w.Write([]byte("ok"))
		if f, ok := w.(http.Flusher); ok {
			f.Flush()
		}
		// restart: the new server takes the port once this one exits
		go func() {
			time.Sleep(500 * time.Millisecond)
			exec.Command("/bin/sh", "-c", "sleep 1; nohup '"+strings.ReplaceAll(server, "'", `'\''`)+"' >/dev/null 2>&1 &").Start()
			os.Exit(0)
		}()
	})
	mux.HandleFunc("/api/reveal", func(w http.ResponseWriter, r *http.Request) {
		var req struct{ Path string }
		json.NewDecoder(r.Body).Decode(&req)
		exec.Command("open", "-R", req.Path).Start()
	})

	lastPing.Store(time.Now().Unix())
	go func() {
		// quit a while after the last browser tab is closed
		for range time.Tick(5 * time.Second) {
			if time.Now().Unix()-lastPing.Load() > 15*60 {
				os.Exit(0)
			}
		}
	}()
	http.Serve(ln, mux)
}
