# ADR 0008 — Color themes

## Decision

This supersedes the color source in [ADR 0002](0002-dual-design-token-system.md). Light and dark colors share a semantic contract. [Theme tokens](../design-system/themes.md) generate Less and TypeScript at development time. CSS resolves mode and color at the nearest theme boundary. Component fallbacks resolve at the point of use so descendant overrides work. Existing public variables and the single style entry remain available.

## Consequences

SSR and CSS-only applications can select a palette before React starts. Portals outside their original DOM subtree must carry their provider scope. Adding a color requires both modes and regenerated files.
