ARG BUILDPLATFORM

# The web UI is platform independent; build it once on the build host.
FROM --platform=$BUILDPLATFORM node:24-alpine AS web
WORKDIR /src/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM --platform=$BUILDPLATFORM golang:1.27-alpine AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY cmd/ cmd/
COPY internal/ internal/
COPY --from=web /src/internal/web/dist/app/ internal/web/dist/app/
ARG TARGETOS TARGETARCH VERSION=dev COMMIT=none
RUN CGO_ENABLED=0 GOOS=${TARGETOS} GOARCH=${TARGETARCH} go build -trimpath \
    -ldflags "-s -w -X github.com/mnorrsken/kur8io-ui/internal/version.Version=${VERSION} -X github.com/mnorrsken/kur8io-ui/internal/version.Commit=${COMMIT}" \
    -o /out/kur8io-ui ./cmd/kur8io-ui

FROM gcr.io/distroless/static:nonroot AS runtime
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/kur8io-ui"]

# Release builds (release.yml): the binaries the release job already
# built, from the named build context "dist", so nothing compiles twice.
FROM runtime AS prebuilt
ARG TARGETOS TARGETARCH
COPY --from=dist --chmod=0755 kur8io-ui_*_${TARGETOS}_${TARGETARCH} /kur8io-ui

FROM runtime
COPY --from=builder /out/kur8io-ui /kur8io-ui
