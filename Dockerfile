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

FROM gcr.io/distroless/static:nonroot
USER 65532:65532
EXPOSE 8080
COPY --from=builder /out/kur8io-ui /kur8io-ui
ENTRYPOINT ["/kur8io-ui"]
