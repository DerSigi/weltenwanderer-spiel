package main

import (
	"fmt"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"tailscale.com/net/netns"
	"tailscale.com/tstest/integration"
	"tailscale.com/tstest/integration/testcontrol"
	"tailscale.com/types/logger"
)

// Für den App-Test desktop/test-launcher.mjs: Das Testprogramm verhält sich mit
// E2E_CONTROL wie der echte Starter, nur mit dem Test-Tailnet statt Tailscale.
func TestMain(m *testing.M) {
	if u := os.Getenv("E2E_CONTROL"); u != "" {
		controlURL = u
		netns.SetEnabled(false)
		main()
		return
	}
	os.Exit(m.Run())
}

// Test-Tailnet für desktop/test-launcher.mjs, läuft nur mit E2E_SERVE=1.
func TestE2ETailnet(t *testing.T) {
	if os.Getenv("E2E_SERVE") == "" {
		t.Skip("nur für desktop/test-launcher.mjs")
	}
	netns.SetEnabled(false)
	ctrl := &testcontrol.Server{DERPMap: integration.RunDERPAndSTUN(t, logger.Discard, "127.0.0.1"), Logf: logger.Discard, AllOnline: true}
	ctrl.HTTPTestServer = httptest.NewServer(ctrl)
	fmt.Println("TAILNET", ctrl.HTTPTestServer.URL)
	time.Sleep(10 * time.Minute)
}
