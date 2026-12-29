# Deploy with Docker Compose

Use a single server with Docker Engine and Docker Compose v2. Clone Hez Track and run these commands from the repository root. The image builds locally and includes Node.js 26. SQLite starts with an empty database; existing D1 data stays on Cloudflare.

## Configure the owner

Copy `.env.example` to `.env` if you don't already have one. Set `OWNER_USERNAME` and generate a strong password in your password manager. In Bash or Zsh, paste the password at the hidden prompt:

```sh
printf 'Owner password: '
IFS= read -rs owner_password
printf '\n'
printf '%s' "$owner_password" | docker run --rm -i node:26-bookworm-slim node -e '
  const { randomBytes, pbkdf2Sync } = require("node:crypto")
  const salt = randomBytes(16)
  const hash = pbkdf2Sync(require("node:fs").readFileSync(0), salt, 100000, 32, "sha256")
  console.log(`${salt.toString("hex")}:${hash.toString("hex")}`)
'
unset owner_password
```

Set `OWNER_PASSWORD_HASH` to the printed `salt:hash` value. Keep `.env` private. Use a username of 1–128 characters and a password of 1–256 characters.

## Start the app

```sh
docker compose up -d --build
docker compose ps
```

Open [localhost:3000/login](http://localhost:3000/login). Change `PORT` in `.env` if the host port is busy. The container listens on port 3000. Set `PUBLIC_SITE_ENABLED=true` to serve the optional landing page and guides. After configuration changes run `docker compose up -d`.

For a public website, visitors' browsers need to reach Hez Track. Configure a reverse proxy on the host to forward `https://analytics.example.com` to `http://127.0.0.1:3000`. Set `PUBLIC_ORIGIN=https://analytics.example.com` using your own hostname, without a trailing slash. Recreate the container, sign in at the HTTPS address, then [record your first page view](quick-start.md). The configured origin controls form validation, secure cookies and tracker links. Forwarded host and protocol headers are ignored.

If startup fails, check `docker compose logs app` for invalid credentials, an invalid origin or database permissions. For a 403 on login, check that the browser origin exactly matches `PUBLIC_ORIGIN`.

## Back up, upgrade and restore

The `analytics` volume holds `/data/hez-track.sqlite` (the image's `DATABASE_PATH`). Run one replica. Keep the same Compose project name and avoid `docker compose down -v`, which deletes the volume.

Stop writes before copying the database. Store the backup securely outside the checkout; it contains session data.

```sh
docker compose stop app
docker compose cp app:/data/hez-track.sqlite ../hez-track-backup.sqlite
docker compose start app
```

After backing up, update the checkout and run `docker compose up -d --build`. Pending SQL migrations run automatically before startup. If a migration fails, the app rolls back that migration and exits.

To restore, use the matching application version and a verified backup. This replaces the current database. Stop the app and take a separate backup first.

```sh
docker compose stop app
docker compose run --rm -T --no-deps app sh -c 'cat > /data/restore.sqlite && mv /data/restore.sqlite /data/hez-track.sqlite' < ../hez-track-backup.sqlite
docker compose up -d
```
