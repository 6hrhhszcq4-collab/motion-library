# Security policy

Motion Library is a local, static web-motion collection and an optional DSH
plugin. The attack surface is small, but you should understand its trust model.

## Reporting a vulnerability

Please **do not open a public issue with exploit details**. If the repository is
hosted on GitHub, use GitHub's private "Report a vulnerability" flow (Security
tab) or contact the maintainers listed in the repository profile. Include the
affected file/version, reproduction steps, and impact. We aim to acknowledge
reports within a few days.

## Trust model

- Runtime code in `motion/`, `assets/`, and recipe `script.js` is ordinary client
  JavaScript. Only run recipes you trust, especially ones contributed by others.
- The DSH gallery renders each preview in a sandboxed iframe (`allow-scripts`,
  without `allow-same-origin`), so recipe scripts cannot reach the parent DSH
  page DOM.
- `motion_add` (DSH plugin) writes recipe files supplied by an agent and then
  executes the library's own `tools/build.mjs`, `tools/check.mjs` and
  `tools/capture-previews.mjs` with Node/Electron. The recipe JavaScript itself
  is only executed in a headless browser page during preview capture.
- Preview capture creates a fresh browser context, uses inline local assets
  only, and aborts HTTP(S) requests. This reduces exfiltration risk but is not a
  hardened sandbox against hostile browser zero-days; treat contributed recipes
  with review and run on a normal user account, not as an administrator.
- Prompt injection in the DSH plugin adds a short instruction section to the
  system prompt describing this library. It does not read conversation data or
  send data to any network service. The library tools read/write only the
  configured `libraryRoot` (the repository root by default).
- There is no server component in the library itself; `tools/serve.mjs` binds to
  `127.0.0.1` for local preview. Do not expose it on a public interface.

## Secrets and personal data

- Never commit `.env`, credentials, tokens, cookies, private keys, or `.dsh`
  profile data.
- Recipes and preview images must contain only fictional demo data: no real
  phone numbers, student records, names of real people, or screenshots of a
  private screen.
- If you discover a secret committed by accident, revoke it immediately; history
  rewriting alone is not enough.

## Supported versions

This is an early-stage project. Security fixes target the current `main` branch
and the latest release. DSH plugin compatibility is pinned in
`plugin/package.json` (`engines.dsh`).
