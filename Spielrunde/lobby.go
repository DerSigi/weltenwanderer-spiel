package main

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"
)

// Offene Lobbys von Freunden finden: Der Launcher zeigt damit, wer gerade hostet.
// Gefragt werden nur Spielgeräte (Namensanfang), nie andere Rechner im Netz.
const gamePrefix = "weltenwanderer-"

type lobbyInfo struct {
	Host    string
	Players int
}

func isGameDevice(name string) bool {
	name = strings.ToLower(name)
	return strings.HasPrefix(name, gamePrefix) || strings.HasPrefix(name, "spielrunde-")
}

// cleanName kürzt einen Spielernamen und entfernt Steuerzeichen.
func cleanName(name string) string {
	name = strings.TrimSpace(strings.Map(func(r rune) rune {
		if r < ' ' || r == 0x7f {
			return -1
		}
		return r
	}, name))
	if r := []rune(name); len(r) > 16 {
		name = string(r[:16])
	}
	return name
}

// findLobbies fragt im Hintergrund nach. Aufruf mit gehaltener Sperre.
func (a *app) findLobbies() {
	if a.probing {
		return
	}
	var targets []string
	for _, p := range a.status.Peers {
		if p.Online && isGameDevice(p.Name) {
			targets = append(targets, p.IP)
		}
	}
	if len(targets) == 0 {
		a.lobbies = nil
		return
	}
	a.probing = true
	node := a.node
	go func() {
		client := &http.Client{Timeout: 3 * time.Second, Transport: &http.Transport{DialContext: node.Dial, DisableKeepAlives: true},
			CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
		found := map[string]*lobbyInfo{}
		var mu sync.Mutex
		var wg sync.WaitGroup
		slots := make(chan struct{}, 8)
		for _, ip := range targets {
			wg.Add(1)
			go func() {
				defer wg.Done()
				slots <- struct{}{}
				defer func() { <-slots }()
				if info := askLobby(client, ip); info != nil {
					mu.Lock()
					found[ip] = info
					mu.Unlock()
				}
			}()
		}
		wg.Wait()
		a.Lock()
		defer a.Unlock()
		a.probing = false
		if a.node == node {
			a.lobbies = found
		}
	}()
}
func askLobby(client *http.Client, ip string) *lobbyInfo {
	req, err := http.NewRequestWithContext(context.Background(), "GET", "http://"+endpoint(ip, 8080)+"/lobby", nil)
	if err != nil {
		return nil
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil
	}
	defer resp.Body.Close()
	var info lobbyInfo
	if resp.StatusCode != 200 || json.NewDecoder(io.LimitReader(resp.Body, 1024)).Decode(&info) != nil {
		return nil
	}
	info.Host = cleanName(info.Host)
	info.Players = max(1, min(info.Players, 100))
	return &info
}
