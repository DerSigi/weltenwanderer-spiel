// Spielrunde verwendet eine eigene tsnet-Identität, niemals den Systemclient.
package main

import (
	"context"
	"crypto/rand"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"os/signal"
	"runtime"
	"sort"
	"strings"
	"sync"
	"syscall"
	"time"

	"tailscale.com/ipn/ipnstate"
	"tailscale.com/ipn/store/mem"
	"tailscale.com/tsnet"
	"tailscale.com/types/logger"
)

//go:embed index.html
var page []byte

type peer struct {
	ID, IP, Name, User string
	Online             bool
}
type view struct {
	Phase, Auth, Account, Network, Name, IP, Message string
	Peers                                            []peer
	Room                                             *request
	Local, Address                                   string
	Connections                                      int32
	Remaining                                        int
}
type app struct {
	sync.Mutex
	node       *tsnet.Server
	dir        string
	room       *bridge
	play       *gameRoom
	html       []byte
	until      time.Time
	web        string
	status     view
	identities map[string]string
}

func (a *app) connect() error {
	if a.node != nil {
		return errors.New("Es läuft bereits eine Sitzung.")
	}
	dir, err := os.MkdirTemp("", "spielrunde-")
	if err != nil {
		return err
	}
	name := fmt.Sprintf("spielrunde-%x", rand.Text()[:4])
	s := &tsnet.Server{Dir: dir, Hostname: name, Store: new(mem.Store), Ephemeral: true, UserLogf: logger.Discard}
	if e := s.Start(); e != nil {
		os.RemoveAll(dir)
		return fmt.Errorf("Spielnetz konnte nicht starten. %w", e)
	}
	a.node = s
	a.dir = dir
	a.until = time.Now().Add(10 * time.Minute)
	a.status = view{Phase: "login", Name: name}
	return nil
}
func (a *app) stop() {
	if a.room != nil {
		a.room.close()
		a.room = nil
	}
	if a.play != nil {
		a.play.close()
		a.play = nil
	}
	a.status.Room = nil
	a.status.Local = ""
	a.status.Address = ""
	a.status.Connections = 0
	a.identities = nil
}
func (a *app) disconnect() {
	a.stop()
	if a.node != nil {
		ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
		if lc, e := a.node.LocalClient(); e == nil && a.status.IP != "" {
			lc.Logout(ctx)
		}
		cancel()
		a.node.Close()
		a.node = nil
		os.RemoveAll(a.dir)
		a.dir = ""
	}
	a.status = view{Phase: "offline"}
}
func loginLink(link string) string {
	u, e := url.Parse(link)
	if e == nil && u.Scheme == "https" && (u.Host == "login.tailscale.com" || u.Host == "controlplane.tailscale.com") && u.User == nil {
		return link
	}
	return ""
}
func (a *app) refresh() {
	if a.node == nil {
		return
	}
	if time.Now().After(a.until) {
		a.disconnect()
		a.status.Message = "Sitzung abgelaufen. Das Spielnetz wurde getrennt."
		return
	}
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	lc, e := a.node.LocalClient()
	var st *ipnstate.Status
	if e == nil {
		st, e = lc.Status(ctx)
	}
	if e != nil || st == nil {
		a.disconnect()
		a.status.Message = "Der Netzwerkstatus ist nicht verfügbar. Bitte erneut verbinden."
		return
	}
	if st.BackendState != "Running" || st.Self == nil {
		if a.status.IP != "" {
			a.disconnect()
			a.status.Message = "Die Verbindung ist abgebrochen. Der Raum wurde geschlossen."
			return
		}
		a.status.Auth = loginLink(st.AuthURL)
		if a.status.Auth == "" && time.Until(a.until) < 9*time.Minute+30*time.Second {
			a.status.Message = "Noch kein Anmeldelink. Internetverbindung prüfen oder die Anmeldung neu starten."
		} else {
			a.status.Message = ""
		}
		if st.BackendState == "NeedsMachineAuth" {
			a.status.Message = "Bitte das Spielgerät in der Tailscale-Konsole des Spielkontos bestätigen."
		}
		return
	}
	ip, _ := a.node.TailscaleIPs()
	if !ip.Is4() {
		a.status.Message = "Für dieses Spielnetz ist eine Tailscale-IPv4-Adresse erforderlich."
		return
	}
	if a.status.Phase != "online" {
		a.until = time.Now().Add(4 * time.Hour)
		a.status.Message = ""
	}
	a.status.Phase = "online"
	a.status.Auth = ""
	a.status.IP = ip.String()
	a.status.Account = st.User[st.Self.UserID].LoginName
	if st.Self.HostName != "" {
		a.status.Name = st.Self.HostName
	}
	if st.CurrentTailnet != nil {
		a.status.Network = st.CurrentTailnet.Name
	}
	a.status.Remaining = int(time.Until(a.until).Seconds())
	a.status.Peers = nil
	devices := map[string]string{}
	for _, p := range st.Peer {
		if p.ID == "" {
			continue
		}
		for _, addr := range p.TailscaleIPs {
			if !addr.Is4() {
				continue
			}
			devices[addr.String()] = string(p.ID)
			a.status.Peers = append(a.status.Peers, peer{string(p.ID), addr.String(), p.HostName, st.User[p.UserID].LoginName, p.Online})
			break
		}
	}
	sort.Slice(a.status.Peers, func(i, j int) bool { return a.status.Peers[i].Name < a.status.Peers[j].Name })
	for ip, id := range a.identities {
		if devices[ip] != id {
			a.stop()
			a.status.Message = "Ein Gerät hat das Netz verlassen. Bitte die Freigabe prüfen und neu starten."
			return
		}
	}
	if a.play != nil {
		a.play.Lock()
		a.status.Connections = int32(len(a.play.guests))
		a.play.Unlock()
		select {
		case <-a.play.ctx.Done():
			a.stop()
			a.status.Message = "Der Spielserver wurde beendet."
			return
		default:
		}
	}
	if a.room != nil {
		a.status.Connections = a.room.count.Load()
		if a.room.failed.Load() {
			a.status.Message = "Spielserver nicht erreichbar. Port und Freigabe prüfen."
		} else {
			a.status.Message = ""
		}
	}
}
func (a *app) startRoom(r request) error {
	a.refresh()
	if a.status.Phase != "online" || a.status.Room != nil {
		return errors.New("Erst verbinden oder die bisherige Runde schließen.")
	}
	if r.Game == "ww" {
		r.Protocol = "tcp"
		r.Port = 8080
	} else if r.Game != "custom" {
		return errors.New("Bitte ein Spiel auswählen.")
	}
	if r.Mode != "join" && r.Mode != "host" || r.Port < 1024 || r.Port > 65535 || endpoint("127.0.0.1", r.Port) == a.web {
		return errors.New("Kein gültiger Spielport.")
	}
	// Auswahl anhand stabiler Geräte-IDs prüfen. Keine frei eingegebenen Ziele.
	valid := map[string]peer{}
	for _, p := range a.status.Peers {
		valid[p.ID] = p
	}
	ids := map[string]string{}
	for i, id := range r.Peers {
		p, ok := valid[id]
		if !ok {
			return errors.New("Gerät nicht mehr verfügbar.")
		}
		ids[p.IP] = id
		r.Peers[i] = p.IP
	}
	if len(ids) == 0 || r.Mode == "join" && len(ids) != 1 {
		return errors.New("Bitte ein passendes Gerät auswählen.")
	}
	if r.Game == "ww" {
		if err := a.startGame(r); err != nil {
			return err
		}
	} else {
		var err error
		a.room, err = newBridge(a.node, a.status.IP, r, r.Port)
		if err != nil {
			return err
		}
		a.status.Local = endpoint("127.0.0.1", r.Port)
		a.status.Address = endpoint(a.status.IP, r.Port)
		if r.Mode == "join" {
			a.status.Address = endpoint(r.Peers[0], r.Port)
		}
	}
	a.identities = ids
	a.status.Room = &r
	a.status.Message = ""
	return nil
}
func (a *app) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Referrer-Policy", "no-referrer")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self' ws://"+a.web+"; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
	if r.Host != a.web {
		http.Error(w, "Nur lokal", 403)
		return
	}
	if r.Method == "GET" && r.URL.Path == "/" && len(a.html) > 0 {
		gamePage(w, a.html, true)
		return
	}
	if r.Method == "GET" && r.URL.Path == "/play" && r.Header.Get("Origin") == "http://"+a.web {
		a.Lock()
		game := a.play
		a.Unlock()
		if game == nil {
			http.Error(w, "Keine Runde", 409)
			return
		}
		game.local(w, r)
		return
	}
	if r.Method == "GET" && (r.URL.Path == "/andere" || r.URL.Path == "/") {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Write(page)
		return
	}
	if r.URL.Path != "/api" || r.Method != "POST" || r.Header.Get("Origin") != "http://"+a.web || r.Header.Get("Content-Type") != "application/json" {
		http.Error(w, "Nur lokale Bedienung", 403)
		return
	}
	var q request
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 8192)).Decode(&q) != nil {
		http.Error(w, "Eingabe ungültig", 400)
		return
	}
	a.Lock()
	defer a.Unlock()
	var err error
	switch q.Action {
	case "status":
	case "connect":
		err = a.connect()
	case "disconnect":
		a.disconnect()
	case "start":
		err = a.startRoom(q)
	case "stop":
		a.stop()
		a.status.Message = ""
	default:
		err = errors.New("Unbekannte Aktion.")
	}
	if err != nil {
		http.Error(w, err.Error(), 400)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(a.status)
}
func main() {
	// Keine vorhandenen Schlüssel, OAuth-Daten oder Steuerungsserver übernehmen.
	for _, v := range os.Environ() {
		key, _, _ := strings.Cut(v, "=")
		if strings.HasPrefix(strings.ToUpper(key), "TS_") {
			os.Unsetenv(key)
		}
	}
	l, e := net.Listen("tcp4", "127.0.0.1:0")
	if e != nil {
		fmt.Println(e)
		return
	}
	a := &app{html: loadGame(), web: l.Addr().String(), status: view{Phase: "offline"}}
	addr := "http://" + a.web + "/"
	fmt.Println("Spielrunde  ·  Im Browser öffnen:", addr, "\nZum Beenden Strg+C drücken. Das Fenster während der Runde offen lassen.")
	server := http.Server{Handler: a, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, IdleTimeout: 30 * time.Second}
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancel()
	go func() { server.Serve(l); cancel() }()
	if len(os.Args) < 2 || os.Args[1] != "--no-browser" {
		var cmd *exec.Cmd
		switch runtime.GOOS {
		case "windows":
			cmd = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", addr)
		case "darwin":
			cmd = exec.Command("/usr/bin/open", addr)
		default:
			cmd = exec.Command("xdg-open", addr)
		}
		go cmd.Run()
	}
	tick := time.NewTicker(2 * time.Second)
	defer tick.Stop()
	for {
		select {
		case <-ctx.Done():
			server.Close()
			a.Lock()
			a.disconnect()
			a.Unlock()
			return
		case <-tick.C:
			a.Lock()
			a.refresh()
			a.Unlock()
		}
	}
}
