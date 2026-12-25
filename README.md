# kur8io-ui

Web UI for [Kuratio](https://github.com/mnorrsken/kur8io), the offline-first
Kubernetes operator that detects and repairs faults in cluster
infrastructure.

> **Status: pre-alpha.** The UI shows Kuratio's checks, runbooks, incidents,
> remediations and Policy. It changes nothing in the cluster, unless you turn on
> approvals: then a signed-in user can approve or reject a remediation.

## What it shows

- **Overview:** remediations waiting for approval or held by Kuratio, open and
  Undiagnosed incidents, each domain's mode, nodes in maintenance, checks and runbooks
  with errors, recently finished remediations.
- **Incidents:** severity, evidence, diagnosis, history, the evidence bundle and
  notification state, the runbook used and the other runbooks for the check, and
  what keeps the repair from going on.
- **Remediations:** why one waits or stopped, each runbook step with its
  status, target and node, who approved it, and Approve and Reject buttons when
  you turn them on.
- **Checks and runbooks:** severity, source, `faultWhen`, evidence rules, steps and
  preconditions, circuit breakers, and the objects they link to. For each
  runbook, what Kuratio does when it matches (records only, waits for approval,
  runs on its own, ...) and why, by Kuratio's own rules (v0.16.0).
- **Policy:** the mode asked for and the mode in force per domain, the soak
  period, auto-approved runbooks, maintenance, rate limits, windows,
  exclusions, plugins.
- **Catalog:** every source, probe and action that checks and runbooks can use, of
  Kuratio itself and of the plugins, with parameters, results and an example, and which
  rules use it.
- Kubernetes Events and the YAML of every object. Pages update live.

## How it works

One Go binary serves a JSON API and the embedded Svelte app. It watches the
five Kuratio kinds (`kur8io.nlforge.se/v1alpha1`) through the API server,
the same way `kubectl` does: it never talks to Kuratio's controller or
agents, and Kuratio does not depend on it. Objects reach the browser as the
API server holds them, so fields newer than this UI still show.

## Run it

```sh
make fixture   # a made-up cluster on http://localhost:8080, no kubeconfig needed
make run       # the current kubeconfig context, read-only
make dev       # backend plus Vite with hot reload on http://localhost:5173
```

Flags (environment variables in brackets): `-listen` (`LISTEN_ADDR`,
`:8080`), `-kubeconfig` (`KUBECONFIG`), `-fixture`, `-log-level`
(`LOG_LEVEL`), and the OIDC flags below.

## Helm chart

```sh
helm install kur8io-ui oci://ghcr.io/mnorrsken/charts/kur8io-ui -n kur8io-system
kubectl -n kur8io-system port-forward svc/kur8io-ui 8080:80
```

The chart's ClusterRole allows `get`, `list`, `watch` on the five Kuratio
resources and `list` on Events. Nothing else: approvals use the rights of the
user, see below.

Each release has an image (`ghcr.io/mnorrsken/kur8io-ui`, linux/amd64 and
linux/arm64), a chart with the same version, and Linux binaries that run
outside the cluster with your kubeconfig.

### Login

Without login, anyone who reaches the Service can read incidents and their
evidence. Set `auth.oidc.enabled=true` with `issuerURL`, `clientID`,
`redirectURL` (`https://<host>/auth/callback`) and an `existingSecret` with
the keys `client-secret` and `session-key` (32 or more random bytes).
`allowedGroups` and `allowedEmails` limit who may sign in.

### Approve from the UI

Set `auth.oidc.approvals=true` as well, and a remediation that waits for a human
gets Approve and Reject buttons. The UI has no right of its own to do this. It
sends the user's ID token to the Kubernetes API server, as Headlamp does, so
Kubernetes knows who it is and its RBAC decides. This needs:

- The API server trusts the OIDC issuer, with the UI's client ID as an audience.
  It is best to give the UI a client of its own; with an
  `AuthenticationConfiguration`, add its ID to `jwt[].issuer.audiences` and set
  `audienceMatchPolicy: MatchAny`.
- The ID token has the claims that the API server reads for user and groups.
  Often that means `scopes: "openid profile email groups"`.
- The user may patch remediations:

  ```yaml
  apiVersion: rbac.authorization.k8s.io/v1
  kind: ClusterRole
  metadata:
    name: kuratio-approver
  rules:
    - apiGroups: ["kur8io.nlforge.se"]
      resources: ["remediations"]
      verbs: ["patch"]
  ```

  RBAC cannot limit this to `spec.approval`, but Kuratio's CRD refuses changes to
  the other spec fields.

The token is kept encrypted in cookies that scripts cannot read, until it
expires. After that, reading still works and the UI asks the user to sign in
again before an approval.

The user's name is written to the object as the field manager of
`spec.approval`, and the UI shows it. It is a label: somebody who may patch
remediations can write another name with kubectl. The proof is the API server's
audit log.

## Development

- `make test`: Go tests, svelte-check and vitest. `make lint`, `make race`,
  `make vuln`, `make helm-lint`.
- Never commit details of a real cluster. Fixtures use made-up names; run
  `make leakcheck` (denylist in `~/.config/kur8io-ui/leak-denylist`).
- The plan and milestones are on the wiki page "Kuratio UI".

## License

Apache-2.0.
