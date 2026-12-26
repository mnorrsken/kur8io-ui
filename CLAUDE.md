# kur8io-ui

Web UI for Kuratio (`../kur8io`). Go backend (`cmd/kur8io-ui`, `internal/`)
serving a Svelte 5 / SvelteKit static SPA (`web/`) embedded with go:embed,
the same stack as trivyal. Helm chart in `charts/kur8io-ui`.

The plan is the wiki page `Kuratio UI` (milestones, open questions,
decisions). Kuratio's own design is wiki `Kuratio`.

## Rules

- Never put cluster details in the repo: fixtures (`internal/fixture`) and
  docs use made-up names. `make leakcheck` before committing.
- The UI talks only to the API server, never to Kuratio's controller or
  agents. Its own ServiceAccount is read-only. A write uses the signed-in
  user's token (`internal/kube/approve.go`, `edit.go`), never the UI's own rights, and
  Kubernetes RBAC decides who may do it.
- Objects go to the browser raw (managedFields and last-applied dropped).
  Kuratio's Go types (`github.com/mnorrsken/kur8io/api/v1alpha1`, pinned to
  a tag) are used only to link objects and to call `pkg/decision`, Kuratio's
  own rules for modes and what happens next: never copy those rules here.
  What rules can be built from comes from its `pkg/catalog`, not from a list here. A
  field the UI has no view for falls back to the generic `Value` component,
  never to a blank.

## Commands

- `make build`, `make test` (Go, svelte-check, vitest), `make lint`,
  `make race`, `make vuln`, `make helm-lint`, `make leakcheck`.
- `make fixture` / `make dev-fixture`: made-up cluster. `make run` /
  `make dev`: current kubeconfig, read-only.

## Conventions

- Web imports use `#lib/<file>.ts` from routes, relative imports inside
  `src/lib`. List filters live in the URL (`lib/filter.ts`, `FilterBar`).
- Status colors come from the tokens in `web/src/app.css` and always sit
  next to a text label (`Pill`).

## Release notes (differs from the wiki "GitHub Release Process" skill)

- Changelog heading `## [X.Y.Z] - YYYY-MM-DD`.
- `release.yml` on `v*` tags: tests, multi-arch image, chart (version set
  from the tag), Linux binaries and the GitHub release.
- Web and Go are built once per release, in the `build` job. The image is the
  Dockerfile's `prebuilt` target, which copies those binaries from the named
  build context `dist`. The default target still builds from source (CI,
  `make docker-build`).
