# Deploy to a host

This guide installs Sjodur on one host with the files in `deploy/compose/`. For the reasoning behind the setup, see [Deployment](../explanation/deployment.md).

## Before you start

You need:

- a host with Docker Engine and Compose v2
- three DNS records pointing at it, for the app, for Keycloak and for the API
- ports 80 and 443 reachable from the internet
- published images, see below

## 1. Publish the images

Pushing a version tag builds both images and pushes them to the GitHub Container Registry:

```bash
git tag v1.0.0
```

```bash
git push origin v1.0.0
```

The release workflow creates `ghcr.io/bacant/sjodur-frontend` and `ghcr.io/bacant/sjodur-backend` with the tags `1.0.0`, `1.0` and `latest`. In a fork, the owner is your account.

Make the packages public in the GitHub package settings, or run `docker login ghcr.io` with a token on the host.

## 2. Configure the installation

On the host:

```bash
git clone https://github.com/bacant/sjodur.git
```

```bash
cd sjodur/deploy/compose
```

```bash
cp .env.example .env && chmod 600 .env
```

Edit `.env`:

- Set the domains and `ACME_EMAIL`.
- Replace `OWNER` in `FRONTEND_IMAGE` and `BACKEND_IMAGE`, and set `SJODUR_VERSION`.
- Fill every empty secret with its own output of `openssl rand -base64 32`.

All variables are listed in [Configuration](../reference/configuration.md#compose-installation).

## 3. Generate the Keycloak realm

```bash
./scripts/render-realm.sh
```

The script writes `keycloak/realm-sjodur.json` with your domain and client secret. Run it before the first start: Keycloak imports the file only once.

## 4. Start

```bash
docker compose up -d
```

Follow the certificate issuance:

```bash
docker compose logs -f caddy
```

The first start takes a few minutes, because Keycloak initialises its database and the other services wait for it.

## 5. Create the first user

1. Open `https://<SJODUR_AUTH_DOMAIN>/admin` and sign in with `KEYCLOAK_ADMIN` and `KEYCLOAK_ADMIN_PASSWORD` from `.env`.
2. In the realm `sjodur`, create a user, set a password and assign the role `user`. Assign `admin` as well if needed.
3. In the realm `master`, create a permanent administrator and delete the bootstrap one.
4. Sign in on `https://<SJODUR_DOMAIN>` with the new user.

## 6. Finish the setup

- Configure e-mail in the realm settings; without it, password resets do not work.
- Enable a one-time password in the realm's authentication settings if you want a second factor.
- Set up [backups](back-up-and-restore.md) and copy them off the host.
- Keep the clock in sync with NTP. Token validation tolerates 60 seconds of skew.

If something does not start, see [Fix deployment problems](fix-deployment-problems.md).
