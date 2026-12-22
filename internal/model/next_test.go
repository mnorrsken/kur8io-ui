package model_test

import (
	"slices"
	"testing"

	"github.com/mnorrsken/kur8io-ui/internal/model"
)

func TestNext(t *testing.T) {
	step := func(action map[string]any) map[string]any { return map[string]any{"name": "s", "action": action} }
	runbook := func(risk string, actions ...map[string]any) map[string]any {
		steps := []any{}
		for _, a := range actions {
			steps = append(steps, step(a))
		}
		return obj("Runbook", "rb", map[string]any{"domain": "node", "risk": risk, "steps": steps}, nil)
	}
	policy := func(mode string, agent string) map[string]any {
		status := map[string]any{"domains": []any{map[string]any{"name": "node", "mode": mode, "enforceTime": "2026-01-01T00:00:00Z"}}}
		if agent != "" {
			status["conditions"] = []any{map[string]any{"type": "NodeAgent", "status": agent}}
		}
		return obj("Policy", "cluster", map[string]any{"domains": []any{map[string]any{"name": "node", "mode": mode}}}, status)
	}
	reboot, restart := map[string]any{"type": "RebootNode"}, map[string]any{"type": "RestartPod"}
	plugin := map[string]any{"type": "Plugin", "plugin": map[string]any{"plugin": "ceph", "action": "RestartDaemon", "scope": "Cluster"}}
	tests := []struct {
		name    string
		policy  map[string]any
		runbook map[string]any
		next    string
		reason  string
		risk    string
		runsOn  []string
	}{
		{"no policy", nil, runbook("low", restart), "Record", "ModeObserve", "low", []string{"controller"}},
		{"suggest", policy("suggest", "True"), runbook("low", restart), "Approval", "AwaitingApproval", "low", []string{"controller"}},
		{"low risk in enforce", policy("enforce", "True"), runbook("low", reboot), "Run", "LowRisk", "low", []string{"agent"}},
		{"agent off", policy("enforce", "False"), runbook("low", restart, reboot), "Report", "NoNodeAgent", "low", []string{"controller", "agent"}},
		{"agent off, not needed", policy("enforce", "False"), runbook("low", restart), "Run", "LowRisk", "low", []string{"controller"}},
		{"agent not reported", policy("enforce", ""), runbook("low", reboot), "Run", "LowRisk", "low", []string{"agent"}},
		{"plugin action not allowed", policy("enforce", "True"), runbook("low", plugin), "Skip", "PluginNotAllowed", "high", []string{"controller"}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			src := mapSource{model.Runbooks: {tt.runbook}}
			if tt.policy != nil {
				src[model.Policies] = []map[string]any{tt.policy}
			}
			s := model.Build(src)
			row := s.RunbookRow(s.Runbooks["rb"])
			if n := row.Next; n.Next != tt.next || n.Reason != tt.reason || n.Risk != tt.risk || n.Message == "" {
				t.Errorf("next = %+v, want %s, %s, %s", n, tt.next, tt.reason, tt.risk)
			}
			if !slices.Equal(row.RunsOn, tt.runsOn) {
				t.Errorf("runs on %v, want %v", row.RunsOn, tt.runsOn)
			}
		})
	}
}
