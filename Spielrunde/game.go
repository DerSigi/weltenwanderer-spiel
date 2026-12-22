package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"sync"
	"time"

	"github.com/coder/websocket"
	"tailscale.com/tsnet"
)

// Der Gastgeber simuliert die Partie im bisherigen GameServer im Browser.
// Jeder Gast bekommt eine feste Verbindungsnummer vom Starter. Die lokale
// Steuerung und das Spielnetz haben getrennte Listener und HTTP-Handler.
type gameRoom struct {
	sync.Mutex
	ctx      context.Context
	cancel   context.CancelFunc
	node     *tsnet.Server
	address  string
	hostMode bool
	allowed  map[string]bool
	server   *http.Server
	host     *playerSocket
	guests   map[int]*playerSocket
	next     int
	html     []byte
	open     bool   // alle Geräte im Tailscale-Netz dürfen beitreten
	name     string // Name des Gastgebers für die Lobby-Anzeige
}
type frame struct {
	ID   int    `json:"id"`
	Data string `json:"data,omitempty"`
}
type playerSocket struct {
	ws  *websocket.Conn
	out chan []byte
}

func player(ctx context.Context, ws *websocket.Conn) *playerSocket {
	p := &playerSocket{ws, make(chan []byte, 256)}
	go func() {
		defer ws.CloseNow()
		for {
			select {
			case <-ctx.Done():
				return
			case data := <-p.out:
				limit, cancel := context.WithTimeout(ctx, 6*time.Second)
				err := ws.Write(limit, websocket.MessageText, data)
				cancel()
				if err != nil {
					return
				}
			}
		}
	}()
	return p
}
func (p *playerSocket) send(data []byte) {
	select {
	case p.out <- data:
	default:
		p.ws.CloseNow()
	}
}
func (p *playerSocket) forward(f frame) {
	data, _ := json.Marshal(f)
	p.send(data)
}
func loadGame() []byte {
	// Die Desktop-App übergibt den aktuellen (ggf. aktualisierten) Spielstand.
	if f := os.Getenv("SPIELRUNDE_HTML"); f != "" {
		if html, err := os.ReadFile(f); err == nil {
			return html
		}
	}
	exe, _ := os.Executable()
	for _, dir := range []string{filepath.Dir(exe), filepath.Dir(filepath.Dir(exe))} {
		html, err := os.ReadFile(filepath.Join(dir, "Weltenwanderer.html"))
		if err == nil {
			return html
		}
	}
	return nil
}
func (a *app) startGame(r request) error {
	if len(a.html) == 0 {
		return errors.New("Weltenwanderer.html fehlt. Bitte das vollständige Paket entpacken.")
	}
	g := &gameRoom{node: a.node, html: a.html, hostMode: r.Mode == "host", open: r.Open, name: cleanName(r.Nick), guests: map[int]*playerSocket{}, allowed: map[string]bool{}}
	g.ctx, g.cancel = context.WithCancel(context.Background())
	if g.hostMode {
		for _, ip := range r.Peers {
			g.allowed[ip] = true
		}
		g.address = endpoint(a.status.IP, 8080)
		ln, err := a.node.Listen("tcp4", g.address)
		if err != nil {
			g.cancel()
			return errors.New("Der Spielport ist belegt. Bitte die vorige Runde schließen.")
		}
		g.server = &http.Server{Handler: http.HandlerFunc(g.remote), ReadHeaderTimeout: 6 * time.Second, IdleTimeout: 30 * time.Second}
		go func() { g.server.Serve(ln); g.cancel() }()
	} else {
		g.address = endpoint(r.Peers[0], 8080)
	}
	a.play = g
	a.status.Address = g.address
	a.status.Local = a.web
	return nil
}
func (g *gameRoom) close() {
	g.cancel()
	if g.server != nil {
		g.server.Close()
	}
}
func gamePage(w http.ResponseWriter, html []byte, local bool) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Referrer-Policy", "no-referrer")
	if local {
		html = bytes.Replace(html, []byte("<html "), []byte("<html data-spielrunde "), 1)
	}
	w.Write(html)
}
func (g *gameRoom) remote(w http.ResponseWriter, r *http.Request) {
	ip, _, _ := net.SplitHostPort(r.RemoteAddr)
	if !g.open && !g.allowed[ip] || r.Method != "GET" || r.Host != g.address {
		http.Error(w, "Dieses Gerät ist nicht freigegeben.", 403)
		return
	}
	if r.URL.Path == "/" {
		gamePage(w, g.html, false)
		return
	}
	if r.URL.Path == "/lobby" {
		g.Lock()
		info := lobbyInfo{Host: g.name, Players: len(g.guests) + 1}
		ready := g.host != nil
		g.Unlock()
		if !ready {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		json.NewEncoder(w).Encode(info)
		return
	}
	if r.URL.Path != "/ws" || r.Header.Get("Origin") != "http://"+g.address {
		http.NotFound(w, r)
		return
	}
	ws, err := websocket.Accept(w, r, nil)
	if err != nil {
		return
	}
	defer ws.CloseNow()
	ws.SetReadLimit(65536)
	ctx, cancel := context.WithCancel(g.ctx)
	defer cancel()
	g.Lock()
	host := g.host
	if host == nil || len(g.guests) >= 32 {
		g.Unlock()
		return
	}
	g.next++
	id := g.next
	g.guests[id] = player(ctx, ws)
	g.Unlock()
	defer func() {
		g.Lock()
		delete(g.guests, id)
		g.Unlock()
		host.forward(frame{ID: id})
	}()
	for {
		typ, data, err := ws.Read(ctx)
		if err != nil || typ != websocket.MessageText || len(data) == 0 || !json.Valid(data) {
			return
		}
		host.forward(frame{id, string(data)})
	}
}
func (g *gameRoom) local(w http.ResponseWriter, r *http.Request) {
	ws, err := websocket.Accept(w, r, nil)
	if err != nil {
		return
	}
	defer ws.CloseNow()
	ctx, cancel := context.WithCancel(g.ctx)
	defer cancel()
	ws.SetReadLimit(1 << 20)
	if !g.hostMode {
		defer g.cancel()
		// Nur die ausgewählte Tailscale-Adresse kontaktieren. Keine Cookies oder
		// Verwaltungsanfragen des lokalen Browsers an den Gastgeber weiterleiten.
		dialCtx, end := context.WithTimeout(ctx, 10*time.Second)
		remote, _, e := websocket.Dial(dialCtx, "ws://"+g.address+"/ws", &websocket.DialOptions{
			HTTPClient: &http.Client{Transport: &http.Transport{DialContext: g.node.Dial}, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }},
			HTTPHeader: http.Header{"Origin": []string{"http://" + g.address}},
		})
		end()
		if e != nil {
			return
		}
		defer remote.CloseNow()
		remote.SetReadLimit(1 << 20)
		copyMessages := func(dst, src *websocket.Conn) {
			defer cancel()
			for {
				typ, data, e := src.Read(ctx)
				if e != nil || typ != websocket.MessageText || dst.Write(ctx, typ, data) != nil {
					return
				}
			}
		}
		go copyMessages(remote, ws)
		copyMessages(ws, remote)
		return
	}
	g.Lock()
	if g.host != nil {
		g.Unlock()
		return
	}
	g.host = player(ctx, ws)
	g.Unlock()
	defer g.cancel()
	for {
		_, data, e := ws.Read(ctx)
		if e != nil {
			return
		}
		var msg frame
		if json.Unmarshal(data, &msg) != nil {
			return
		}
		g.Lock()
		p := g.guests[msg.ID]
		g.Unlock()
		if p != nil {
			if msg.Data == "" {
				p.ws.CloseNow()
			} else {
				p.send([]byte(msg.Data))
			}
		}
	}
}
