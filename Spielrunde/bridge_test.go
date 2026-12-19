package main

import (
	"context"

	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"strings"
	"testing"
	"time"

	"tailscale.com/ipn/store/mem"
	"tailscale.com/net/netns"
	"tailscale.com/tsnet"
	"tailscale.com/tstest/integration"
	"tailscale.com/tstest/integration/testcontrol"
	"tailscale.com/types/logger"
)

func TestSpielnetz(t *testing.T) {
	for _, k := range []string{"TS_AUTHKEY", "TS_AUTH_KEY", "TS_CLIENT_ID", "TS_CLIENT_SECRET", "TS_ID_TOKEN", "TS_AUDIENCE"} {
		t.Setenv(k, "")
	}
	netns.SetEnabled(false)
	t.Cleanup(func() { netns.SetEnabled(true) })
	ctrl := &testcontrol.Server{DERPMap: integration.RunDERPAndSTUN(t, logger.Discard, "127.0.0.1"), MagicDNSDomain: "test.ts.net", Logf: logger.Discard}
	ctrl.HTTPTestServer = httptest.NewServer(ctrl)
	t.Cleanup(ctrl.HTTPTestServer.Close)
	ctx, cancel := context.WithTimeout(context.Background(), 45*time.Second)
	defer cancel()
	start := func(name string) (*tsnet.Server, string) {
		s := &tsnet.Server{Dir: t.TempDir(), Hostname: name, Store: new(mem.Store), Ephemeral: true, ControlURL: ctrl.HTTPTestServer.URL, UserLogf: logger.Discard}
		if _, e := s.Up(ctx); e != nil {
			t.Fatal(e)
		}
		t.Cleanup(func() { s.Close() })
		ip, _ := s.TailscaleIPs()
		return s, ip.String()
	}
	host, hip := start("host")
	guest, gip := start("gast")
	other, _ := start("fremd")
	tcp, e := net.Listen("tcp4", "127.0.0.1:0")
	if e != nil {
		t.Fatal(e)
	}
	defer tcp.Close()
	port := tcp.Addr().(*net.TCPAddr).Port
	udp, e := net.ListenPacket("udp4", tcp.Addr().String())
	if e != nil {
		t.Fatal(e)
	}
	defer udp.Close()
	go func() {
		for {
			c, e := tcp.Accept()
			if e != nil {
				return
			}
			go func() { defer c.Close(); io.Copy(c, c) }()
		}
	}()
	go func() {
		p := make([]byte, 1500)
		for {
			n, a, e := udp.ReadFrom(p)
			if e != nil {
				return
			}
			udp.WriteTo(p[:n], a)
		}
	}()
	h, e := newBridge(host, hip, request{Mode: "host", Peers: []string{gip}, Protocol: "both", Port: 25112}, port)
	if e != nil {
		t.Fatal(e)
	}
	defer h.close()
	j, e := newBridge(guest, gip, request{Mode: "join", Peers: []string{hip}, Protocol: "both", Port: 25112}, 0)
	if e != nil {
		t.Fatal(e)
	}
	defer j.close()
	check := func(c net.Conn) bool {
		c.SetDeadline(time.Now().Add(3 * time.Second))
		if _, e := c.Write([]byte("spiel")); e != nil {
			return false
		}
		reply := make([]byte, 5)
		_, e := io.ReadFull(c, reply)
		return e == nil && string(reply) == "spiel"
	}
	for _, a := range []net.Addr{j.tcp.Addr(), j.udp.LocalAddr()} {
		for {
			c, e := net.DialTimeout(a.Network(), a.String(), time.Second)
			if e != nil {
				t.Fatal(e)
			}
			ok := check(c)
			c.Close()
			if ok {
				t.Log(a.Network(), "vom Gast zum Spiel und zurück")
				break
			}
			if ctx.Err() != nil {
				t.Fatal(a.Network(), "keine Antwort")
			}
			time.Sleep(250 * time.Millisecond)
		}
	}
	c, e := other.Dial(ctx, "tcp", endpoint(hip, 25112))
	if e != nil {
		t.Fatal(e)
	}
	if check(c) {
		t.Fatal("Fremdes Gerät zugelassen")
	}
	c.Close()
	c, e = net.Dial("tcp", j.tcp.Addr().String())
	if e != nil {
		t.Fatal(e)
	}
	defer c.Close()
	if !check(c) {
		t.Fatal("Spielsitzung fehlt")
	}
	h.close()
	if check(c) {
		t.Fatal("Sitzung nach Raumende offen")
	}
	t.Log("Fremdgerät abgelehnt und bestehende Sitzung beendet")

	j.close()
	html, e := os.ReadFile("../Weltenwanderer.html")
	if e != nil {
		t.Fatal(e)
	}
	initApp := func(s *tsnet.Server) *app {
		a := &app{node: s, until: time.Now().Add(time.Hour), html: html}
		test := httptest.NewServer(a)
		t.Cleanup(test.Close)
		a.web = test.Listener.Addr().String()
		a.refresh()
		return a
	}
	a, b := initApp(host), initApp(guest)
	idFor := func(a *app, addr string) string {
		for _, p := range a.status.Peers {
			if p.IP == addr {
				return p.ID
			}
		}
		t.Fatal("Gerät fehlt")
		return ""
	}
	if a.startRoom(request{Mode: "host", Game: "ww", Peers: []string{"unbekannt"}}) == nil {
		t.Fatal("Unbekanntes Gerät zugelassen")
	}
	if err := a.startRoom(request{Mode: "host", Game: "ww", Peers: []string{idFor(a, gip)}}); err != nil {
		t.Fatal(err)
	}
	defer a.stop()
	if err := b.startRoom(request{Mode: "join", Game: "ww", Peers: []string{idFor(b, hip)}}); err != nil {
		t.Fatal(err)
	}
	defer b.stop()
	client := &http.Client{Transport: &http.Transport{DialContext: guest.Dial}, Timeout: 4 * time.Second}
	for _, path := range []string{"/", "/api", "/andere", "/play"} {
		resp, err := client.Get("http://" + a.status.Address + path)
		if err != nil {
			t.Fatal(err)
		}
		body, _ := io.ReadAll(resp.Body)
		resp.Body.Close()
		if path == "/" {
			if resp.StatusCode != 200 || strings.Contains(string(body), "<html data-spielrunde") || !strings.Contains(string(body), "Weltenwanderer") {
				t.Fatal("Gastseite ungültig")
			}
		} else if resp.StatusCode == 200 {
			t.Fatal("Verwaltung öffentlich", path)
		}
	}
	if _, err := exec.LookPath("node"); err == nil {
		cmd := exec.CommandContext(ctx, "node", "../tools/test-spielnetz.mjs", "ws://"+a.web+"/play", "ws://"+b.web+"/play")
		out, err := cmd.CombinedOutput()
		t.Log(string(out))
		if err != nil {
			t.Fatal(err)
		}
	}
	a.until = time.Now().Add(-time.Minute)
	a.refresh()
	if a.status.Phase != "offline" || a.node != nil || a.room != nil || a.play != nil {
		t.Fatal("Ablauf hat Sitzung nicht beendet")
	}
}
func TestLokaleSteuerung(t *testing.T) {
	a := &app{web: "127.0.0.1:8089", status: view{Phase: "offline"}}
	for _, origin := range []string{"https://example.org", "", "http://127.0.0.1:8089"} {
		req := httptest.NewRequest("POST", "http://"+a.web+"/api", strings.NewReader(`{"Action":"status"}`))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Origin", origin)
		w := httptest.NewRecorder()
		a.ServeHTTP(w, req)
		if (origin == "http://"+a.web) != (w.Code == 200) {
			t.Fatal("Herkunft nicht geprüft")
		}
	}
	if loginLink("https://login.tailscale.com.example.org/test") != "" || loginLink("https://login.tailscale.com/a/test") == "" {
		t.Fatal("Anmeldelink nicht geprüft")
	}
}
