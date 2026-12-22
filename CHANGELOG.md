# Changelog

All notable changes to this project are documented here. Headings use
`## [X.Y.Z] - YYYY-MM-DD`; the release workflow takes the notes from them.

## [Unreleased]

## [0.1.1] - 2026-12-22

### Added

- Policy page: the high-risk runbooks that run without approval
  (`spec.autoApprove`), and which plugin actions the Policy does not allow.

### Fixed

- A runbook page no longer says that high risk always waits for a human: it
  follows the Policy's `autoApprove` and the offline last resort.

## [0.1.0] - 2026-12-21

### Added

- Read-only web UI for Kuratio (milestone 1): overview, lists and detail
  pages for incidents, remediations, checks and runbooks, and the cluster
  Policy, with Events, YAML and live updates.
- Fixture mode (`-fixture`) with a made-up cluster.
- Optional OIDC login.
- Helm chart with a read-only ClusterRole.
