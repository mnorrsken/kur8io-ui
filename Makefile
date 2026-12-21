PKG     := github.com/mnorrsken/kur8io-ui
VERSION := $(shell git describe --tags --always --dirty 2>/dev/null || echo dev)
COMMIT  := $(shell git rev-parse --short HEAD 2>/dev/null || echo none)
LDFLAGS := -s -w -X $(PKG)/internal/version.Version=$(VERSION) -X $(PKG)/internal/version.Commit=$(COMMIT)
IMAGE   ?= ghcr.io/mnorrsken/kur8io-ui
WEB_OUT := internal/web/dist/app

# Words that must never appear in the repo (real cluster names), checked in
# tracked and new files. Kept outside the repo on purpose; the check is
# skipped when the file is missing.
LEAK_DENYLIST ?= $(HOME)/.config/kur8io-ui/leak-denylist

.PHONY: all build build-go run fixture dev dev-fixture web web-deps test go-test web-test race vet fmt lint vuln leakcheck helm-lint clean docker-build

all: build

web-deps:
	cd web && npm ci

web: web/node_modules
	cd web && npm run build

web/node_modules:
	cd web && npm ci

build: web
	go build -ldflags '$(LDFLAGS)' -o bin/kur8io-ui ./cmd/kur8io-ui

# Backend only, without rebuilding the UI.
build-go:
	go build -ldflags '$(LDFLAGS)' -o bin/kur8io-ui ./cmd/kur8io-ui

# Against the current kubeconfig (read-only).
run: build
	./bin/kur8io-ui

# A made-up cluster, no kubeconfig needed.
fixture: build
	./bin/kur8io-ui -fixture

# Backend plus the Vite dev server with hot reload on http://localhost:5173
# (proxies /api to the backend). dev reads the current kubeconfig,
# dev-fixture the made-up cluster.
dev: build-go
	@trap 'kill 0' EXIT; ./bin/kur8io-ui -listen 127.0.0.1:8080 & cd web && npm run dev

dev-fixture: build-go
	@trap 'kill 0' EXIT; ./bin/kur8io-ui -listen 127.0.0.1:8080 -fixture & cd web && npm run dev

test: go-test web-test

go-test:
	go test ./...

web-test: web/node_modules
	cd web && npm run check && npm test

race:
	go test -race ./...

vet:
	go vet ./...

fmt:
	gofmt -w cmd internal

lint:
	golangci-lint run

vuln:
	go run golang.org/x/vuln/cmd/govulncheck@v1.9.0 ./...

leakcheck:
	@if [ -s "$(LEAK_DENYLIST)" ]; then \
		if git ls-files -z -co --exclude-standard | xargs -0 grep -n -i -w -F -f "$(LEAK_DENYLIST)" -- 2>/dev/null; then \
			echo "leakcheck: cluster-specific names found (see above)"; exit 1; \
		else echo "leakcheck: ok"; fi; \
	else echo "leakcheck: no denylist at $(LEAK_DENYLIST), skipped"; fi

helm-lint:
	helm lint charts/kur8io-ui
	helm template charts/kur8io-ui | kubectl apply --dry-run=client -f - >/dev/null

clean:
	rm -rf bin dist $(WEB_OUT) web/.svelte-kit

docker-build:
	docker build --build-arg VERSION=$(VERSION) --build-arg COMMIT=$(COMMIT) -t $(IMAGE):$(VERSION) .
