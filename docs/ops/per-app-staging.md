# Staging per app — the gallery's site and the shop's site

The runbook for TASKS.md 25.6 (the gallery's staging site) and 24.4 (the shop's), PLAN-V2 §4.5:
each app on its own CloudPanel Node site, pm2 process, port, database, backup, media bucket and
key, `.env` and release subdir. Today's shape — one site `uindies` serving both hostnames from
`engine/apps/web` — is [helios-staging.md](helios-staging.md); DEPLOYMENT.md §2–§9 still holds for
everything this page does not change. Nothing here has been run on Helios yet (2026-12-01): it is
the prepared list, tested locally as far as a workstation can (see the end).

**Who may do what.** Writes to Helios staging fall under the owner's standing go-ahead (DR-15). The
steps marked **👤** need the owner's explicit go-ahead first, every time: anything destructive
(dropping a database, deleting a site, a bucket or a key), any DNS change, and any production
credential. Secrets are generated on the host and written straight into a file; never print one,
paste one into a chat or a ticket, or pass one on a command line other users can read.

## The target

|                       | Gallery (25.6)                               | Shop (24.4)                                    |
| --------------------- | -------------------------------------------- | ---------------------------------------------- |
| App · tarball subdir  | `engine/apps/gallery` · `gallery/`           | `engine/apps/shop` · `shop/`                   |
| CloudPanel site       | `indies-gallery.gaiada.com` (**new**)        | `old-east-indies.gaiada.com` (today's site)    |
| Site user · pm2 name  | `ugallery`                                   | `uindies` (kept: see "Why the shop keeps")     |
| Port (loopback)       | `4036` — confirm free first                  | `4030`                                         |
| Database · role       | `indies_gallery` · `indies_gallery`          | `indies_shop` · `indies_shop`                  |
| Backup                | `indies_gallery` in `/etc/indies/backup-databases` | `indies_shop` in the same list           |
| Media bucket · key    | `indies-gallery-media` · `indies-gallery`    | `indies-shop-media` · `indies-shop`            |
| `MEDIA_PUBLIC_URL`    | `https://indies-gallery.gaiada.com/_media`   | `https://old-east-indies.gaiada.com/_media`    |
| Private bucket        | `archive-masters` (masters, under `masters/`) | `archive-masters` (see "Open")               |
| Sister link           | `SHOP_ORIGIN=https://old-east-indies.gaiada.com` | `GALLERY_ORIGIN=https://indies-gallery.gaiada.com` |

**Why the shop keeps `uindies`.** CloudPanel keys a site by its domain, and today's site *is*
`old-east-indies.gaiada.com`. A second site for that domain cannot exist beside it; making one means
deleting `uindies` first (its home, releases and `.env` go with it — **👤**). Keeping the site user
and pointing it at the shop's release is reversible and keeps the pm2 name the poller reloads. Order
matters: the gallery moves out first, then `uindies` switches from `engine/apps/web` to the shop.

## Before anything (read-only, as root on Helios)

```
ss -ltn 'sport = :4036'                       # must print the header only: the port is free
df -h / ; free -g                             # DEPLOYMENT.md §10: alert above 80% disk
pg_lsclusters                                 # Postgres 18 on 5432
command -v clpctl mc pm2
export MC_HOST_rustfs="http://$(cat /etc/indies/rustfs/access-key):$(cat /etc/indies/rustfs/secret-key)@127.0.0.1:4032"
mc ls rustfs                                  # indies-media, archive-masters today
cat /etc/indies/backup-databases              # indies_db today
```

## The release, by hand (until the pipeline packs per app)

On **Linux** (WSL or a container: a Windows build packs win32 sharp), on the reviewed commit:

```
bash scripts/ops/pack.sh --app gallery --build --out /tmp/rel     # or --app shop
# prints /tmp/rel/production-<stamp>-<sha>.tar.gz; .sha256 beside it; no "-dirty" for a release
scp /tmp/rel/production-<stamp>-<sha>.{tar.gz,sha256} helios:/tmp/
```

Each tarball holds `<app>/` with the standalone server, `RELEASE.txt` (commit, entry, start
command, database and the migrations bundled), `env.template` (the `.env` keys, names only) and
`ecosystem.config.cjs.example`. On Helios, as the site user (`runuser -l <user>`):

```
cd /tmp && sha256sum -c production-<stamp>-<sha>.sha256
d=~/releases/deploy_production-<stamp>-<sha> && mkdir -p "$d" && tar -xzf /tmp/production-<stamp>-<sha>.tar.gz -C "$d"
cat "$d/<app>/RELEASE.txt"
```

## The gallery's site (25.6)

1. **Take the gallery's hostname off today's site.** CloudPanel → `old-east-indies.gaiada.com` →
   Vhost: remove `indies-gallery.gaiada.com` from `server_name`. Save; `nginx -t`. From here until
   step 12 the gallery's host answers CloudPanel's default page — expected on staging.
2. **The site.** As root (the password is random, never printed, and locked straight after; SSH to
   the site user is by key):
   ```
   clpctl site:add:nodejs --domainName=indies-gallery.gaiada.com --nodejsVersion=22 --appPort=4036 \
     --siteUser=ugallery --siteUserPassword="$(openssl rand -hex 24)" && usermod -L ugallery
   ```
   Then CloudPanel → SSL/TLS → Let's Encrypt for `indies-gallery.gaiada.com`. DNS does not change:
   the name already points at Helios.
3. **The media location.** CloudPanel → `indies-gallery.gaiada.com` → Vhost, inside the `server { }`
   that proxies to `127.0.0.1:4036`:
   ```
   location ^~ /_media/ {
     limit_except GET HEAD { deny all; }
     proxy_pass http://127.0.0.1:4032/indies-gallery-media/;
     proxy_set_header Host 127.0.0.1:4032;
     proxy_set_header Authorization "";
     proxy_set_header Cookie "";
     proxy_hide_header Set-Cookie;
   }
   ```
4. **The database.** As root; the role gets its password from the prompt, never a command line:
   ```
   runuser -u postgres -- psql -X -v ON_ERROR_STOP=1 <<'SQL'
   CREATE ROLE indies_gallery LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE CONNECTION LIMIT 20;
   COMMENT ON ROLE indies_gallery IS 'indies-provision';
   CREATE DATABASE indies_gallery OWNER indies_gallery ENCODING 'UTF8' TEMPLATE template0;
   REVOKE ALL ON DATABASE indies_gallery FROM PUBLIC;
   \c indies_gallery
   CREATE EXTENSION IF NOT EXISTS unaccent;
   CREATE EXTENSION IF NOT EXISTS pg_trgm;
   SQL
   runuser -u postgres -- psql -X -c '\password indies_gallery'    # paste a fresh openssl rand -hex 20
   ```
5. **Its backup.** `echo indies_gallery >> /etc/indies/backup-databases` — the existing
   `indies-db-backup.timer` (19:40 UTC, 7 days, `pg_restore --list` checked) dumps every database
   listed. Proved in step 13.
6. **Its bucket and key.** Render `@engine/media`'s policy documents for this bucket, then make the
   bucket, its anonymous read under `derivatives/` and `iiif/`, the policy and the key. `mc admin
   user add` without a secret argument prompts for it (type a fresh `openssl rand -hex 20`; never
   put it on the command line, which every local user can read):
   ```
   P=/root/indies-policies-gallery && install -d -m 700 "$P"
   for f in media-public-read media-writer masters-writer; do
     sed -e 's/{{mediaBucket}}/indies-gallery-media/g' -e 's/{{mastersBucket}}/archive-masters/g' \
       <checkout>/engine/packages/media/src/storage/policies/$f.json >"$P/$f.json"
   done
   mc mb rustfs/indies-gallery-media
   mc anonymous set-json "$P/media-public-read.json" rustfs/indies-gallery-media
   node -e 'const a=require(process.argv[1]),b=require(process.argv[2]);console.log(JSON.stringify({Version:a.Version,Statement:[...a.Statement,...b.Statement]}))' \
     "$P/media-writer.json" "$P/masters-writer.json" >"$P/indies-gallery-app.json"
   mc admin policy create rustfs indies-gallery-app "$P/indies-gallery-app.json"
   mc admin user add rustfs indies-gallery          # prompts for the secret
   mc admin policy attach rustfs indies-gallery-app --user indies-gallery
   ```
   The bucket's CORS must admit `https://indies-gallery.gaiada.com` for GET and HEAD (the viewer
   fetches `info.json`): the same rules as `indies-media`'s today (`lib/storage.sh`,
   `cors-media.json`), with this origin alone.
7. **Its `.env`.** As `ugallery`, from the release's template (names only), mode 600:
   ```
   install -d -m 700 ~/shared && install -m 600 "$d/gallery/env.template" ~/shared/.env
   ```
   Then edit `~/shared/.env`. The plain values:
   `SITE_HOSTS=indies-gallery.gaiada.com`, `SHOP_ORIGIN=https://old-east-indies.gaiada.com`,
   `RUN_MIGRATIONS=1`, `HOSTNAME=localhost`, `PORT=4036`, `REVALIDATE_ORIGIN=http://127.0.0.1:4036`,
   `DATABASE_URL=postgres://indies_gallery:<the role's password>@127.0.0.1:5432/indies_gallery`,
   `S3_ENDPOINT=http://127.0.0.1:4032`, `S3_BUCKET=indies-gallery-media`,
   `S3_ACCESS_KEY_ID=indies-gallery`, `MEDIA_PUBLIC_URL=https://indies-gallery.gaiada.com/_media`,
   `MASTERS_BUCKET=archive-masters`, `MASTERS_ACCESS_KEY_ID=indies-gallery`, `SMTP_HOST=127.0.0.1`,
   `SMTP_PORT=4034`, `SMTP_USER` as in `uindies`' file, `SMTP_FROM_ADDRESS=no-reply@indies-gallery.gaiada.com`.
   The secrets, each generated in place so no value is printed:
   ```
   for k in PAYLOAD_SECRET REVALIDATE_SECRET CRON_SECRET; do
     sed -i "s/^$k=\$/$k=$(openssl rand -hex 32)/" ~/shared/.env
   done
   ```
   `S3_SECRET_ACCESS_KEY` and `MASTERS_SECRET_ACCESS_KEY` hold the key's secret from step 6 (the
   same value in both); `SMTP_PASS` is Mailpit's (`/etc/indies/mailpit/smtp-password`, root);
   `TURNSTILE_*`, `ANTHROPIC_*` (`ANTHROPIC_BASE_URL` on staging, OA8) and `AI_*` as `uindies`' file
   has them. Never `GALLERY_HOSTS`, `SHOP_HOSTS` or `LOCAL_PRODUCTION_BUILD`. Check the keys, never
   the values: `cut -d= -f1 ~/shared/.env | sort | uniq -d` prints nothing.
8. **pm2.** As `ugallery`: copy `$d/gallery/ecosystem.config.cjs.example` to
   `~/ecosystem.config.cjs`, replace `<site-user>` with `ugallery` and `<port>` with `4036`. As root,
   the unit and logrotate as `uindies` has them: copy `/etc/systemd/system/pm2-uindies.service` to
   `pm2-ugallery.service` and `/etc/logrotate.d/pm2-uindies` to `pm2-ugallery`, replacing `uindies`
   with `ugallery` throughout; `systemctl daemon-reload && systemctl enable pm2-ugallery.service`.
9. **The first release and migration.** As `ugallery`: `ln -sfn "$d/gallery" ~/current`, then
   `pm2 start ~/ecosystem.config.cjs && pm2 save`. The first `/api/health` applies
   `cms-gallery`'s migrations (`RELEASE.txt` lists them) under the advisory lock:
   ```
   for i in 1 2 3 4 5 6; do curl -s -m 20 -o /dev/null -w '%{http_code}\n' \
     -H 'Host: indies-gallery.gaiada.com' http://127.0.0.1:4036/api/health; sleep 5; done
   ```
   200 by the last try. A 503 body names the failing check, never a secret: `pm2 logs ugallery`.
10. **The seed** (staging only, from a workstation). Tunnel Postgres and RustFS, then seed with the
    gallery's own database and bucket in the process's environment (it wins over any `.env.local`):
    ```
    ssh -N -L 15432:127.0.0.1:5432 -L 14032:127.0.0.1:4032 helios &
    DATABASE_URL='postgres://indies_gallery:<pw>@127.0.0.1:15432/indies_gallery' \
      S3_ENDPOINT=http://127.0.0.1:14032 S3_BUCKET=indies-gallery-media \
      S3_ACCESS_KEY_ID=indies-gallery S3_SECRET_ACCESS_KEY='<secret>' \
      MASTERS_BUCKET=archive-masters MASTERS_ACCESS_KEY_ID=indies-gallery MASTERS_SECRET_ACCESS_KEY='<secret>' \
      pnpm data:seed --app gallery
    ```
    Read the two secrets from the host into the shell (`read -rs`), never type them into the line.
    Idempotent (25.5.c): a second run adds nothing.
11. **The first owner.** Open `https://indies-gallery.gaiada.com/admin` and create the owner at
    once (the open first-user form closes after it); keep the credentials where `uindies`' are,
    `/etc/indies/staging-admin/` (600, root).
12. **Health from outside.** `curl -s https://indies-gallery.gaiada.com/api/health` → 200, the body
    naming `staging`; the home, an item with deep zoom, `/sell-to-us` at 390 and 1280.
13. **Backup proof.** `systemctl start indies-db-backup.service`, then
    `ls -l /var/backups/indies/indies_gallery/` holds a dump that `pg_restore --list` reads.

**Rollback (gallery).** Point `current` back and reload: `ln -sfn ~/releases/<previous>/gallery
~/current && pm2 reload ugallery` (or `gaiada-deploy --rollback --site-user ugallery --domain
indies-gallery.gaiada.com --type node --subdir gallery` once the poller deploys it). Migrations
are additive (CONVENTIONS.md §13), so the previous release runs on the newer schema. To undo the
whole site (**👤**): put `indies-gallery.gaiada.com` back into `uindies`' `server_name`, stop
`ugallery`'s pm2, and only then `clpctl site:delete`.

## The shop's site (24.4), on `uindies`

1. **Database, backup, bucket and key** — steps 4–6 above with `indies_shop`, `indies-shop-media`,
   key `indies-shop`, policy `indies-shop-app`; `echo indies_shop >> /etc/indies/backup-databases`.
   The media location in `old-east-indies.gaiada.com`'s vhost changes its `proxy_pass` bucket to
   `indies-shop-media` at step 4 below, not before (today's app still reads `indies-media`).
2. **The shop's `.env`, beside today's.** As `uindies`, keep today's file and write the shop's next
   to it: `cp -p ~/shared/.env ~/shared/.env.web-$(date -u +%Y%m%dT%H%M%SZ)` then
   `install -m 600 "$d/shop/env.template" ~/shared/.env.shop`, and fill it as step 7 above with:
   `SITE_HOSTS=old-east-indies.gaiada.com`, `GALLERY_ORIGIN=https://indies-gallery.gaiada.com`,
   `PORT=4030`, `REVALIDATE_ORIGIN=http://127.0.0.1:4030`, the `indies_shop` URL, the
   `indies-shop-media` bucket and key, `MEDIA_PUBLIC_URL=https://old-east-indies.gaiada.com/_media`,
   `MIDTRANS_MODE=simulate` (until the owner's sandbox keys: **👤**), the `GOOGLE_MAPS_*` pair as
   today's file has it, and fresh `PAYLOAD_SECRET`, `REVALIDATE_SECRET`, `CRON_SECRET`,
   `BAG_COOKIE_KEY` (`openssl rand -hex 32`) and `ORDER_LINK_KEY` (`openssl rand -base64 32`).
   A new `PAYLOAD_SECRET`: the shop's database is new, so no session or token depends on the old one.
3. **Migrate and seed before the switch** (DEPLOYMENT.md §4: a long migration runs before the
   reload). From the workstation tunnel as step 10 above, `DATABASE_URL` the `indies_shop` URL:
   `pnpm --filter @engine/cms-shop migrate`, then `pnpm data:seed --app shop` with the shop's bucket
   variables (about 18 minutes with the 156 designs' pictures).
4. **The switch** — the one moment the shop's host changes app. As `uindies`:
   `mv ~/shared/.env.shop ~/shared/.env`; `ln -sfn "$d/shop" ~/current`; in
   `~/ecosystem.config.cjs` change `engine/apps/web/server.js` to `engine/apps/shop/server.js`;
   then `pm2 delete uindies && pm2 start ~/ecosystem.config.cjs && pm2 save` (a script change
   needs a restart, not a reload). Change the vhost's `/_media/` `proxy_pass` to
   `indies-shop-media`. Health as step 9 with `Host: old-east-indies.gaiada.com` on port 4030.
   **Do not re-run `helios-provision.sh` for `uindies` after this** until `lib/sites.sh` knows the
   per-app shape: it would write `engine/apps/web/server.js` back into the ecosystem file.
5. **Check** `/api/health` 200 on `https://old-east-indies.gaiada.com`, a product page with "See the
   original" linking `https://indies-gallery.gaiada.com/…` (200), a simulator purchase to tracking,
   `/admin` — and the gallery's host unaffected (24.4.d).

**Rollback (shop).** As `uindies`: the saved `~/shared/.env.web-<stamp>` back to `~/shared/.env`,
`current` back to the last `web/` release, the ecosystem file's script back to
`engine/apps/web/server.js`, `pm2 delete uindies && pm2 start ~/ecosystem.config.cjs && pm2 save`,
the `/_media/` location back to `indies-media`. Today's `indies_db` is untouched by the switch, so
this is the old site exactly (put `indies-gallery.gaiada.com` back in `server_name` too if the
gallery's site is being rolled back with it).

## The pipeline (after both sites run by hand)

`gaiada-poll` reads `.gaiadeploy.yml`'s list and unpacks each entry's `subdir` from the release's
one tarball, so one tarball can carry both apps: `pack.sh --app shop --app gallery` makes exactly
that. The change, in one reviewed PR, once both sites are healthy by hand:

- `release.yml`: the Assemble and Package steps become
  `bash scripts/ops/pack.sh --app shop --app gallery --out . --name "$name"` (with a build step per
  app before it), and the smoke boots each subdir;
- `.gaiadeploy.yml`: the `uindies` entry's `subdir: web` becomes `subdir: shop`, and a second entry
  `site_user: ugallery`, `domain: indies-gallery.gaiada.com`, `type: node`, `subdir: gallery`.

Until then `pack.sh` with no `--app` change leaves `release.yml` publishing `web/` as today, and
**no release may reach `production` with `subdir: web` after the shop's switch** — it would put
today's app back on `uindies` with the shop's `.env`, which its boot check refuses (no
`GALLERY_HOSTS`): the poller then rolls back. Confirm with the deploy tool's owner that two entries
on one tarball deploy independently before relying on it.

## Open

- **The shop's private-bucket scope.** PLAN-V2 §4.5 says the shop's key writes only under
  `print-files/` in `archive-masters`; `@engine/media`'s policy documents carry no such variant
  yet, so step 1 gives the shop the gallery's two statements. Narrow it when the policy lands.
- **The gallery's jobs.** Today's crontab calls `/api/x/cron/<route>` on port 4030 (the shop's
  routes). The gallery app mounts no cron route; if its media pipeline needs the jobs queue on
  staging, that route and a crontab block for `ugallery` are a follow-up.
- **`helios-provision.sh` per app.** It provisions one site (`lib/sites.sh`, `S_APP=web`); teaching
  it a `--app` spec would replace steps 2–8 with one reviewed, idempotent run.
- **Retiring `indies_db` and `indies-media`** after both sites are proved: a `pg_dump` kept, then
  drop (**👤**), as helios-staging.md's 3.1 retirement did.

## Tested locally (2026-12-01, Windows workstation)

Each app built, packed with `pack.sh --app`, unpacked into a scratch folder, its tree checked
(`server.js`, `.next/static`, `public/`, sharp, the three operator files) and booted from the
unpacked tree on a throwaway database: `/api/health` 200; the gallery's e2e passed against the
packed gallery; the shop's "See the original" passed with both packed apps up
(`.github/scripts/originals-up.sh`). What a workstation cannot test: CloudPanel, the poller, nginx,
TLS and RustFS policies on Helios.

**Windows only.** Next writes the standalone tree's pnpm links as NTFS junctions; `cp -r` and `tar`
under Git Bash cannot make links without admin, so they copy each linked package flat, and a copied
package no longer finds its siblings under `.pnpm` (`Cannot find module '@swc/helpers/…'`, then
`'ws'`). A Linux build and host keep the links (CI, Helios), so nothing in the scripts works around
it. To boot a packed tree on Windows, put the links back as junctions after the copy (no admin
needed; keep sharp's copy, whose `@img` binaries sit beside the server), under a short path
(`subst`) since `mklink` refuses paths past 260 characters; `START_SERVER` lets `originals-up.sh`
use such a stand-in for `start-server.sh`, and `NODE_PRELOAD` maps `*.localhost` for Node.
