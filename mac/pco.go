package main

// Planning Center (Services API) access with a Personal Access Token.
// The token is stored only on this computer, next to the app settings.

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

type pcoCreds struct {
	ID     string `json:"id"`
	Secret string `json:"secret"`
}

var pcoHTTP = &http.Client{Timeout: 90 * time.Second}

func pcoFile() string { return filepath.Join(cfgDir, "planningcenter.json") }

func pcoLoad() pcoCreds {
	var c pcoCreds
	if b, err := os.ReadFile(pcoFile()); err == nil {
		json.Unmarshal(b, &c)
	}
	return c
}

func pcoSave(c pcoCreds) error {
	os.MkdirAll(cfgDir, 0700)
	b, _ := json.Marshal(c)
	return os.WriteFile(pcoFile(), b, 0600)
}

func pcoRequest(method, path string, body []byte) ([]byte, error) {
	c := pcoLoad()
	if c.ID == "" || c.Secret == "" {
		return nil, fmt.Errorf("token do Planning Center não configurado")
	}
	if !strings.HasPrefix(path, "/services/v2/") {
		return nil, fmt.Errorf("caminho não permitido")
	}
	var rd io.Reader
	if body != nil {
		rd = bytes.NewReader(body)
	}
	req, err := http.NewRequest(method, "https://api.planningcenteronline.com"+path, rd)
	if err != nil {
		return nil, err
	}
	req.SetBasicAuth(c.ID, c.Secret)
	req.Header.Set("Accept", "application/json")
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	resp, err := pcoHTTP.Do(req)
	if err != nil {
		return nil, fmt.Errorf("sem conexão com o Planning Center: %v", err)
	}
	defer resp.Body.Close()
	out, _ := io.ReadAll(io.LimitReader(resp.Body, 20<<20))
	if resp.StatusCode == 401 {
		return nil, fmt.Errorf("token inválido (401) — confira o Application ID e o Secret")
	}
	if resp.StatusCode == 403 {
		return nil, fmt.Errorf("sem permissão para isso no Planning Center (403)")
	}
	if resp.StatusCode >= 300 {
		s := string(out)
		if len(s) > 200 {
			s = s[:200]
		}
		return nil, fmt.Errorf("Planning Center respondeu %d: %s", resp.StatusCode, s)
	}
	return out, nil
}

func pcoDownload(attachmentID string) (string, error) {
	for _, ch := range attachmentID {
		if ch < '0' || ch > '9' {
			return "", fmt.Errorf("id de arquivo inválido")
		}
	}
	b, err := pcoRequest("POST", "/services/v2/attachments/"+attachmentID+"/open", []byte(`{"data":{"type":"AttachmentActivity","attributes":{}}}`))
	if err != nil {
		return "", err
	}
	var r struct {
		Data struct {
			Attributes struct {
				AttachmentURL string `json:"attachment_url"`
			} `json:"attributes"`
		} `json:"data"`
	}
	json.Unmarshal(b, &r)
	u := r.Data.Attributes.AttachmentURL
	if !strings.HasPrefix(u, "https://") {
		return "", fmt.Errorf("o Planning Center não devolveu o link do arquivo")
	}
	resp, err := pcoHTTP.Get(u)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		return "", fmt.Errorf("download do arquivo falhou (%d)", resp.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, 60<<20))
	if err != nil {
		return "", err
	}
	return base64.StdEncoding.EncodeToString(data), nil
}

// pcoUpload sends a file to Planning Center and attaches it to a song arrangement.
func pcoUpload(arg string) (string, error) {
	var req struct {
		Song, Arr, Filename, Data string
	}
	if err := json.Unmarshal([]byte(arg), &req); err != nil {
		return "", err
	}
	for _, id := range []string{req.Song, req.Arr} {
		if id == "" {
			return "", fmt.Errorf("música ou arranjo não informado")
		}
		for _, ch := range id {
			if ch < '0' || ch > '9' {
				return "", fmt.Errorf("id inválido")
			}
		}
	}
	data, err := base64.StdEncoding.DecodeString(req.Data)
	if err != nil {
		return "", err
	}
	c := pcoLoad()
	if c.ID == "" || c.Secret == "" {
		return "", fmt.Errorf("token do Planning Center não configurado")
	}
	// 1) upload the file
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	fw, _ := mw.CreateFormFile("file", req.Filename)
	fw.Write(data)
	mw.Close()
	up, _ := http.NewRequest("POST", "https://upload.planningcenteronline.com/v2/files", &buf)
	up.SetBasicAuth(c.ID, c.Secret)
	up.Header.Set("Content-Type", mw.FormDataContentType())
	resp, err := pcoHTTP.Do(up)
	if err != nil {
		return "", fmt.Errorf("falha ao enviar o arquivo: %v", err)
	}
	body, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	resp.Body.Close()
	if resp.StatusCode >= 300 {
		s := string(body)
		if len(s) > 200 {
			s = s[:200]
		}
		return "", fmt.Errorf("upload recusado (%d): %s", resp.StatusCode, s)
	}
	var one struct {
		Data struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	var many struct {
		Data []struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	fileID := ""
	if json.Unmarshal(body, &many) == nil && len(many.Data) > 0 {
		fileID = many.Data[0].ID
	} else if json.Unmarshal(body, &one) == nil {
		fileID = one.Data.ID
	}
	if fileID == "" {
		return "", fmt.Errorf("o Planning Center não devolveu o id do arquivo enviado")
	}
	// 2) attach it to the arrangement
	payload, _ := json.Marshal(map[string]any{"data": map[string]any{"type": "Attachment", "attributes": map[string]any{
		"file_upload_identifier": fileID, "filename": req.Filename}}})
	b, err := pcoRequest("POST", "/services/v2/songs/"+req.Song+"/arrangements/"+req.Arr+"/attachments", payload)
	if err != nil {
		return "", err
	}
	var att struct {
		Data struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	json.Unmarshal(b, &att)
	return att.Data.ID, nil
}

// pcoCall is the single entry point used by the page.
func pcoCall(kind, arg string) (string, error) {
	switch kind {
	case "hascreds":
		c := pcoLoad()
		if c.ID != "" && c.Secret != "" {
			return "1", nil
		}
		return "0", nil
	case "setcreds":
		var c pcoCreds
		if err := json.Unmarshal([]byte(arg), &c); err != nil {
			return "", err
		}
		c.ID, c.Secret = strings.TrimSpace(c.ID), strings.TrimSpace(c.Secret)
		old := pcoLoad()
		if err := pcoSave(c); err != nil {
			return "", err
		}
		if _, err := pcoRequest("GET", "/services/v2/service_types?per_page=1", nil); err != nil {
			pcoSave(old)
			return "", err
		}
		return "ok", nil
	case "clearcreds":
		os.Remove(pcoFile())
		return "ok", nil
	case "get":
		b, err := pcoRequest("GET", arg, nil)
		return string(b), err
	case "file":
		return pcoDownload(arg)
	case "upload":
		return pcoUpload(arg)
	}
	return "", fmt.Errorf("pedido desconhecido")
}
