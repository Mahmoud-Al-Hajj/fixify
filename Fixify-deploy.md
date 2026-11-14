# Fixify server deployment (Oracle Cloud, Always Free)

Set up 2026-11-05. Runbook for the production API server.

## Box

- Oracle Cloud, region eu-milan-1, shape VM.Standard.E2.1.Micro (1 GB RAM, x86, Always Free). A1 Flex was out of capacity; no paid upgrade (decision: $0 only).
- Ubuntu 24.04, public IP 130.110.18.83 (ephemeral; changes only if instance is terminated)
- Domain: fixify-api.duckdns.org (DuckDNS, free) → HTTPS via Caddy / Let's Encrypt
- SSH from laptop (Git Bash): `ssh -i ~/.ssh/fixify-oracle.key ubuntu@130.110.18.83` (key backup in Desktop/FIXIFY KEYS)
- Timezone: Asia/Beirut (OS), so MySQL SYSTEM zone = Beirut; startup clock check passes
- 2 GB swapfile, vm.swappiness=10

## Firewalls (both layers)

- OCI security list (Default Security List for vcn-20261105-2211): ingress TCP 22, 80, 443 from 0.0.0.0/0. Never 3000/3306.
- iptables: ACCEPT 80/443 inserted above REJECT, saved with netfilter-persistent. Don't enable ufw.

## Stack

- MySQL Community 26.10 (calendar versioning, successor of 9.x) from the MySQL APT repo (innovation track)
  - Tuning in /etc/mysql/mysql.conf.d/zz-fixify.cnf: bind 127.0.0.1, mysqlx OFF, performance_schema OFF, buffer pool 128M, max_connections 30
  - root has a password (admin/migrations only). App user `fixify_app`@localhost with SELECT/INSERT/UPDATE/DELETE on fixify.* only.
  - Data loaded from a mysqldump of the laptop's `fixify` DB (14 tables, 8 users, trg_reviews_completed).
- Node 22 (NodeSource), app at /opt/fixify/server, cloned from GitHub branch `dev`
- systemd unit /etc/systemd/system/fixify.service (User=ubuntu, WorkingDirectory=/opt/fixify/server, ExecStart=/usr/bin/node dist/server.js, Restart=on-failure, After=mysql)
- Caddy: /etc/caddy/Caddyfile → `fixify-api.duckdns.org { reverse_proxy 127.0.0.1:3000 }`
- .env on server: chmod 600, own JWT_SECRET (not the laptop's), DB_USER=fixify_app
- Proxy: `app.set('trust proxy', 'loopback')` in src/app.ts (authRateLimiter keys on req.ip), done in server `04b8b07`

## Routine commands (on server)

- Logs: `journalctl -u fixify -f`
- Status: `systemctl is-active mysql caddy fixify`
- Redeploy: `cd /opt/fixify/server && git pull && npm ci --no-audit --no-fund && npm run build && sudo systemctl restart fixify`
- Migrations: by hand as root, before the restart
- Use `tmux new -s work` / `tmux attach -t work` for long commands (SSH drops kill running commands)
- Laptop mysqldump path: "/c/Program Files/MySQL/MySQL Server 9.1/bin/mysqldump.exe"

## Dev build (client, on EAS)

The app on the phone while developing: a dev client that loads its JS from Metro (B1).

- Expo account `mahjooj`, project `@mahjooj/fixify` (`app.json` `extra.eas.projectId`).
- Log in once: `npx eas-cli@27.10.0 login --device --non-interactive` (the plain `login`
  prompts, which Claude Code's `!` can't answer).
- Build after any native change (a new native library, `app.json` plugins or icon):
  `npx eas-cli@27.10.0 build -p android --profile development`. Free tier, queued.
  Or the workflow `.eas/workflows/development-build.yml`: by hand with
  `npx eas-cli@latest workflow:run .eas/workflows/development-build.yml`, and on its own when
  a push to `main` changes `package.json`, `package-lock.json`, `app.json`, `eas.json` or
  `assets/images/` (needs the GitHub repo linked on expo.dev).
- Install the APK from the build page (link or QR), or `adb install -r <apk>`. The first
  install needs the template-key app uninstalled (`adb uninstall com.mahjooj.fixify`), which
  logs you out.
- Then `npm run phone` as before.

## Release APK (client, on the laptop)

The demo build of the client, talking to this server. Built in the client repo
(`Desktop/fixify`).

- API: a release build reads `.env` only (`EXPO_PUBLIC_API_URL=https://fixify-api.duckdns.org`,
  `EXPO_PUBLIC_USE_RN_FETCH=1`). `.env.development.local` (localhost) is for dev builds and is
  never bundled. The API is HTTPS, so the app needs no cleartext setting.
- Build:
  - `npx expo prebuild --platform android --no-install` after any `app.json` or icon change
    (`android/` is gitignored and regenerated; prebuild may clear it first).
  - `cd android && ./gradlew assembleRelease`
  - Output: `android/app/build/outputs/apk/release/app-release.apk`
- Signing: release uses the template debug key (`android/app/debug.keystore`), the same key and
  package (`com.mahjooj.fixify`) as the dev client. Installing it replaces the dev client on the
  phone; `npm run android` brings the dev client back.
- Install only when Mahmoud says: `adb install -r android/app/build/outputs/apk/release/app-release.apk`.
- It uses live `fixify` data: no test taps without Mahmoud's OK.
- The JS is bundled at build time, so rebuild after the last client commit (12 Nov) before
  installing.

## Known risks / open items

- Idle reclaim: Oracle may reclaim Always Free instances idle for 7 days (CPU/network p95 < 20%). Keep off-box backups.
- Backups: nightly DB dump + uploads tar not set up yet.
- Optional: bind app.listen to 127.0.0.1 (currently all interfaces, blocked by both firewalls).
- Before demo: consider merging dev → main and deploying from main.
