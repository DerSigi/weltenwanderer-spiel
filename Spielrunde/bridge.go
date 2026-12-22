package main

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net"
	"sync"
	"sync/atomic"
	"time"

	"tailscale.com/tsnet"
)

// Nur ein Spielport. Das Ziel ist auf dem Host immer die lokale Spielinstanz.
// Beim Beitreten liegt der Eingang ausschließlich auf der Loopback-Adresse.
type bridge struct {
	ctx     context.Context
	cancel  context.CancelFunc
	tcp     net.Listener
	udp     net.PacketConn
	dial    func(context.Context, string, string) (net.Conn, error)
	target  string
	allowed map[string]bool
	slots   chan struct{}
	count   atomic.Int32
	failed  atomic.Bool
	stop    sync.Once
}

func (b *bridge) close() {
	b.stop.Do(func() {
		b.cancel()
		if b.tcp != nil {
			b.tcp.Close()
		}
		if b.udp != nil {
			b.udp.Close()
		}
	})
}
func (b *bridge) accepts(a net.Addr) bool {
	h, _, err := net.SplitHostPort(a.String())
	return err == nil && b.allowed[h]
}
func (b *bridge) connect(proto string) (net.Conn, error) {
	ctx, cancel := context.WithTimeout(b.ctx, 6*time.Second)
	defer cancel()
	c, err := b.dial(ctx, proto, b.target)
	b.failed.Store(err != nil)
	return c, err
}
func (b *bridge) serveTCP() {
	for {
		c, e := b.tcp.Accept()
		if e != nil {
			return
		}
		if !b.accepts(c.RemoteAddr()) {
			c.Close()
			continue
		}
		select {
		case b.slots <- struct{}{}:
		default:
			c.Close()
			continue
		}
		go func() {
			defer func() { <-b.slots }()
			defer c.Close()
			remote, e := b.connect("tcp")
			if e != nil {
				return
			}
			defer remote.Close()
			b.count.Add(1)
			defer b.count.Add(-1)
			stop := context.AfterFunc(b.ctx, func() { c.Close(); remote.Close() })
			defer stop()
			done := make(chan struct{}, 2)
			transfer := func(dst, src net.Conn) {
				io.Copy(dst, src)
				if half, ok := dst.(interface{ CloseWrite() error }); ok {
					half.CloseWrite()
				} else {
					dst.Close()
				}
				done <- struct{}{}
			}
			go transfer(c, remote)
			go transfer(remote, c)
			<-done
			select {
			case <-done:
			case <-time.After(5 * time.Second):
			case <-b.ctx.Done():
			}
		}()
	}
}

// Eigener Ziel-Socket je Spieler und Quellport, damit Antworten getrennt bleiben.
func (b *bridge) serveUDP() {
	var mu sync.Mutex
	peers := map[string]net.Conn{}
	buf := make([]byte, 65535)
	for {
		n, addr, err := b.udp.ReadFrom(buf)
		if err != nil {
			return
		}
		if !b.accepts(addr) {
			continue
		}
		id := addr.String()
		mu.Lock()
		c, ok := peers[id]
		full := len(peers) >= 128
		mu.Unlock()
		if !ok {
			if full {
				continue
			}
			c, err = b.connect("udp")
			if err != nil {
				continue
			}
			mu.Lock()
			peers[id] = c
			mu.Unlock()
			b.count.Add(1)
			go func() {
				stop := context.AfterFunc(b.ctx, func() { c.Close() })
				defer stop()
				defer func() { c.Close(); mu.Lock(); delete(peers, id); mu.Unlock(); b.count.Add(-1) }()
				reply := make([]byte, 65535)
				for {
					c.SetReadDeadline(time.Now().Add(90 * time.Second))
					n, e := c.Read(reply)
					if e != nil {
						return
					}
					if _, e = b.udp.WriteTo(reply[:n], addr); e != nil {
						return
					}
				}
			}()
		}
		c.SetReadDeadline(time.Now().Add(90 * time.Second))
		if _, err = c.Write(buf[:n]); err != nil {
			c.Close()
		}
	}
}

type request struct {
	Action   string
	Mode     string
	Game     string
	Protocol string
	Port     int
	Peers    []string
	Open     bool   // nur Gastgeber: alle Geräte im Tailscale-Netz zulassen
	Nick     string // nur Gastgeber: Name in der Lobby-Anzeige
}

func endpoint(ip string, port int) string { return fmt.Sprintf("%s:%d", ip, port) }
func newBridge(s *tsnet.Server, own string, r request, localPort int) (*bridge, error) {
	if r.Port < 1024 || r.Port > 65535 || len(r.Peers) == 0 {
		return nil, errors.New("Wähle mindestens ein Gerät und einen gültigen Spielport.")
	}
	tcp, udp := r.Protocol == "tcp" || r.Protocol == "both", r.Protocol == "udp" || r.Protocol == "both"
	if !tcp && !udp {
		return nil, errors.New("Ungültiges Spielprotokoll.")
	}
	b := &bridge{slots: make(chan struct{}, 128), allowed: map[string]bool{}}
	b.ctx, b.cancel = context.WithCancel(context.Background())
	var err error
	if r.Mode == "host" {
		for _, ip := range r.Peers {
			b.allowed[ip] = true
		}
		b.target = endpoint("127.0.0.1", localPort)
		b.dial = (&net.Dialer{}).DialContext
		if tcp {
			b.tcp, err = s.Listen("tcp4", endpoint(own, r.Port))
		}
		if err == nil && udp {
			b.udp, err = s.ListenPacket("udp4", endpoint(own, r.Port))
		}
	} else if r.Mode == "join" && len(r.Peers) == 1 {
		b.allowed["127.0.0.1"] = true
		b.target = endpoint(r.Peers[0], r.Port)
		b.dial = s.Dial
		if tcp {
			b.tcp, err = net.Listen("tcp4", endpoint("127.0.0.1", localPort))
		}
		if err == nil && udp {
			b.udp, err = net.ListenPacket("udp4", endpoint("127.0.0.1", localPort))
		}
	} else {
		err = errors.New("Unbekannter Modus")
	}
	if err != nil {
		b.close()
		return nil, fmt.Errorf("Port %d nicht verfügbar. Prüfe, ob er bereits belegt ist.", localPort)
	}
	if tcp {
		go b.serveTCP()
	}
	if udp {
		go b.serveUDP()
	}
	return b, nil
}
