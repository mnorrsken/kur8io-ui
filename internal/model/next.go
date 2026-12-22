package model

import (
	kv1 "github.com/mnorrsken/kur8io/api/v1alpha1"
	"github.com/mnorrsken/kur8io/pkg/decision"
)

// Next is what Kuratio does with an incident that a runbook diagnoses, as far
// as the Policy and the runbook settle it. Pause, windows, cooldown, breakers
// and the like can still hold the remediation; its Progressing condition says
// so.
type Next struct {
	// Next is Record, Report, Skip, Approval or Run.
	Next    string `json:"next"`
	Reason  string `json:"reason"`
	Message string `json:"message"`
	// Risk is the risk it runs at: a plugin can raise the runbook's own.
	Risk string `json:"risk"`
}

// Next asks Kuratio's rules about a runbook. A Kuratio that does not report
// whether its node agent is installed is taken to have it.
func (s *Snapshot) Next(rb *kv1.Runbook) Next {
	var policy *kv1.Policy
	if p := s.Policy(); p != nil {
		policy = &p.Typed
	}
	installed, known := decision.NodeAgent(policy)
	d := decision.Decide(decision.Input{Policy: policy, Runbook: rb, NoAgent: known && !installed})
	return Next{Next: string(d.Next), Reason: string(d.Reason), Message: d.Message, Risk: string(d.Risk)}
}

// runners says who runs a runbook's steps: "controller", "agent" or both.
func runners(rb *kv1.Runbook) []string {
	out := []string{}
	controller := false
	for _, st := range rb.Spec.Steps {
		controller = controller || !decision.NodeSide(st.Action)
	}
	if controller {
		out = append(out, "controller")
	}
	if decision.NeedsAgent(rb) {
		out = append(out, "agent")
	}
	return out
}
