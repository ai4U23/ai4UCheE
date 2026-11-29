# Deployment Guide — ai4UCheE (ChemEng's Intelligent Workbench)

## 1. Live Production Deployment (`chemeng.ai4u.now` & `chemeng` on Tailscale)

ChemEng's Intelligent Workbench (`ai4UCheE`) is deployed on the **`chemeng`** AWS Lightsail instance (Debian 13.7 amd64, 2 vCPU / 4 GB RAM / 80 GB SSD, `ap-southeast-1a`, account `411156014852`) on the `duc.a.nguyen@` tailnet and publicly routed at **`https://chemeng.ai4u.now`** via Cloudflare Tunnel (`chemie-workbench`). *Migrated from the InstaBox sandbox to Lightsail on 2026-11-03 (plan `261103-1047-chemeng-aws-lightsail-migration`): always-on, no idle suspend, no runtime cap. The old InstaBox box survives as cold rollback under the tailnet name `chemeng-insta` (alias `chemie`) until 2026-11-17.*

### Live Endpoints
- **Public HTTPS Endpoint (Cloudflare Tunnel)**: [https://chemeng.ai4u.now](https://chemeng.ai4u.now) / [https://chemeng.ai4u.now/health](https://chemeng.ai4u.now/health) (legacy alias `https://chemie.ai4u.now` still resolves)
- **Workbench Web UI & Unified API (Tailnet Port 80)**: [http://chemeng](http://chemeng) / [http://100.84.137.43](http://100.84.137.43)
- **Workbench Web UI & Unified API (Tailnet Port 3000)**: [http://chemeng:3000](http://chemeng:3000) / [http://100.84.137.43:3000](http://100.84.137.43:3000)
- **Python FastAPI PerryEngine Sidecar (Tailnet Port 8001)**: [http://chemeng:8001/health](http://chemeng:8001/health) / [http://100.84.137.43:8001/docs](http://100.84.137.43:8001/docs)
- **Public GitHub Repository**: [https://github.com/ai4U23/ai4UCheE](https://github.com/ai4U23/ai4UCheE)

### Remote Directory & Systemd Units on `chemeng`
- **Checkout Path**: `/data/home/ai4UCheE` (path parity with the old box was preserved during migration)
- **Python Runtime**: uv-managed CPython 3.12.15 at `/data/home/.local/share/uv/python/cpython-3.12.15-linux-x86_64-gnu/` (copied verbatim from the old box during migration; sidecar venv symlinks into it)
- **Reference Textbooks Path (gitignored, all 6 on `/data/home/ai4UCheE/`)**:
  - `Perry's Chemical Engineers' Handbook, 9th Edition.pdf` (215.2 MB, 2,274 pages)
  - `Elements of Chemical Reaction Engineering, 7th Edition -- H_ Scott Fogler & Bryan R_ Goldsmith & Eranda Nikolla & -- 2025 -- Pearson.epub` (43.8 MB)
  - `Transport Phenomena, Revised 2nd Edition -- Robert Byron Bird; Warren E Stewart; Edwin N Lightfoot -- 2nd, 2006.pdf` (7.9 MB)
  - `Introduction to Chemical Engineering Thermodynamics 9th -- Hendrick Van Ness, Michael  Abbott, Joseph Mauk Smith, Mark -- 9th Edition, PT, 2021.pdf` (76.2 MB)
  - `Separation Process Principles with Applications Using -- J_ D_ Seader, Ernest J_ Henley, D_ Keith Roper -- 4, 2015-12-23.pdf` (7.2 MB)
  - `Chemical Process Safety- Fundamentals with Applications, 4th -- Daniel A_ Crowl & Joseph F_ Louvar -- 2019.pdf` (23.4 MB)
- **FTS5 Corpus Index (`out/textbook-corpus/textbooks-fts.sqlite`, gitignored):** Built locally (Mac Studio, `out/` + `*.sqlite` in `.gitignore`) and **synced to the Lightsail box at `/data/home/ai4UCheE/out/textbook-corpus/textbooks-fts.sqlite`** — the engine's repo-root default path finds it there with no `CHE_TEXTBOOK_FTS_DB` env needed (verified live 2026-11-29: `source_mode: "fts5"`, 10,760 chunks / 2,073 table chunks across 6 books). On a fresh box where the file is absent, `/api/v1/textbooks/{stats,search,tables}` and Tier-2 Co-Pilot degrade cleanly to `source_mode: "toc_fallback"` + the built-in 12-table curated catalog; restore by re-syncing the SQLite file (scp per the file-sync flow below) or pointing `CHE_TEXTBOOK_FTS_DB` at a copy.
- **Cloudflare Tunnel (`chemie-workbench`)**:
  - Tunnel ID: `6aeedb2a-9324-4c9a-b75e-650ca6731f7d`
  - DNS CNAME: `chemeng.ai4u.now` -> `6aeedb2a-9324-4c9a-b75e-650ca6731f7d.cfargotunnel.com` (primary; legacy alias `chemie.ai4u.now` -> same target)
  - Remote Config & Credentials: `/etc/cloudflared/config.yml` (`0644`) & `/etc/cloudflared/6aeedb2a-9324-4c9a-b75e-650ca6731f7d.json` (`0600`, root-owned, never in git; the account-level `cert.pem` intentionally was NOT copied to this box)
- **Systemd Services**:
  - `perry-engine.service` — Python 3.12 Uvicorn FastAPI sidecar on `0.0.0.0:8001`
  - `perry-workbench.service` — Express + Vite production bundle server on `0.0.0.0:3000` (proxies `/health`, `/api/v1/*`, `/api/perry/*` to `127.0.0.1:8001`)
  - `perry-workbench-http.service` — Express + Vite production bundle server on `0.0.0.0:80` (`CAP_NET_BIND_SERVICE`)
  - `cloudflared-chemeng.service` — Cloudflare Tunnel connector (`--protocol http2`, `Restart=always`, `RestartSec=5s`) routing `chemeng.ai4u.now` (and legacy `chemie.ai4u.now`) -> `http://127.0.0.1:3000`

### Pre-Deploy Gate (local, mandatory since 2026-11-04)
```bash
npm test && npm run test:e2e   # 72 Vitest + 20 Playwright E2E (auto-starts vite :5179)
# Optional — same suite against the live box AFTER deploy:
E2E_BASE_URL=https://chemeng.ai4u.now npm run test:e2e
```
The E2E suite (`tests/e2e/`) codifies the R1–R4 browser-QA rounds (mission solve,
DEF-2 layout regression at 4 viewports, EN↔VI locale, showcase anchor nav, all 6
workbench mounts). No CI — this gate runs on the laptop before every file-sync.

### Redeploy / Reboot / Snapshot Commands
```bash
# Deploy changed files to chemeng (Lightsail; Tailscale SSH as admin).
# NOTE: the box has NO git binary (the migration rsynced the tree, path parity) and
# Tailscale SSH may demand an interactive re-auth check (visit the printed login URL once,
# from a TTY session) — piped/non-TTY ssh sessions block silently on that check.
# Unblocking without a TTY (proven 2026-11-06): run ONE probe under a PTY to surface the
# login URL, `open` it for the user, and DO NOT probe again until they confirm — every new
# SSH attempt mints a fresh auth URL and invalidates the one being completed:
#   python3 - <<'PY'   # pty.fork + ssh -o ControlPath=none chemeng 'echo SSH_OK' + 30s read
#   import os, pty ... # (see plans/journals/2026-11-06-r7-*.md for the full probe script)
#   PY
# Working file-sync flow (proven 2026-11-04): push to GitHub locally, then sync only
# the changed files and rebuild on-box (package-lock unchanged → npm install is skippable):
scp -o ControlPath=none <changed-files> chemeng:/tmp/
ssh -o ControlPath=none chemeng 'set -e
  R=/data/home/ai4UCheE
  sudo cp /tmp/<each-changed-file> $R/<same-relative-path>   # repeat per file
  sudo chown -R user:user $R
  cd $R && sudo -u user npm run build
  sudo systemctl restart perry-engine perry-workbench perry-workbench-http'

# Verify health + that the served bundle is the new build:
curl -sS https://chemeng.ai4u.now/health
curl -sS https://chemeng.ai4u.now/ | grep -c <marker-of-new-build>

# Reboot the instance (snapshots survive; public IP may change — durable access is Tailscale + tunnel):
aws lightsail reboot-instance --instance-name chemeng --region ap-southeast-1

# Restore point taken at migration time:
aws lightsail get-instance-snapshots --region ap-southeast-1 --query "instanceSnapshots[?name=='chemeng-post-migration-261103'].state" --output text

# Long-term alternative (NOT provisioned): install git on the box + GitHub auth, then a plain
# `git pull` flow works; today the file-sync flow above is the only proven path.
```

### Always-On Notes
The Lightsail instance runs 24/7 with no idle suspend or runtime cap (unlike the retired InstaBox Free plan). Cost: ~$24/mo (medium_3_0 dual-stack) + ~$2/mo snapshot. Rollback runbook (old box lives until 2026-11-17): `plans/261103-1047-chemeng-aws-lightsail-migration/rollback-runbook.md`.

---


## 2. Local Development Stack

### Prerequisites
- Node.js 20+ and npm
- Python 3.12 with `uv`
- Local *Perry's Chemical Engineers' Handbook, 9th Edition.pdf* at repo root (or `PERRY_PDF_PATH` env var)

### Running Locally
1. **Python Sidecar (`services/perry-engine`)**:
   ```bash
   cd services/perry-engine
   uv venv .venv --python 3.12
   uv pip install --python .venv/bin/python -e .
   PYTHONPATH=. .venv/bin/uvicorn main:app --host 127.0.0.1 --port 8001 --reload
   ```

2. **Frontend Workbench (`src/`)**:
   ```bash
   npm install
   npm run dev
   ```

### Server-Only Environment Variables (Two-Tier AI Co-Pilot Gateway)

`.env.example` documents the server-only contract — copy it to `.env` for local runs. Zero secrets are ever committed (repo invariant #3): `GATEWAY_API_KEY` is documented **empty** by default, which forces the deterministic Tier-1 ChE Tutor fallback (same behavior as zero-key / Vitest runs).

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `GATEWAY_URL` | `https://gateway.ai4u.now` | Base URL of the Tier-2 OpenAI-compatible LLM gateway (`POST /v1/chat/completions`) |
| `GATEWAY_API_KEY` | *(empty — server-only secret, never committed)* | Bearer key for the Tier-2 gateway; when unset the Express route serves the Tier-1 deterministic Perry tutor |
| `GATEWAY_MODEL` | `gemini-4-argon-low` | Tier-2 chat-completion model ID (hard `4500 ms` `AbortSignal.timeout`) |

- **Vite dev `/api` proxy**: `vite.config.ts` forwards `/api/*` to `http://127.0.0.1:3000`, so `npm run dev` reaches the Express host's `POST /api/copilot` and `GET /api/copilot/status`. In production Express serves `dist/` directly, so browser-relative `/api` calls hit the same host with no proxy.
- `PERRY_SIDECAR_URL` (default `http://127.0.0.1:8001`) still routes `/api/v1/*` and `/api/perry/*` to the deterministic FastAPI sidecar.
