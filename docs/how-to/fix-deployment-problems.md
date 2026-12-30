# Fix deployment problems

Start with the state of the services and the log of the one that is not healthy:

```bash
docker compose ps
```

```bash
docker compose logs --tail 100 backend
```

## The frontend exits with "Refusing to start in production"

The message lists what is missing: development secrets, a session secret that is too short, no `REDIS_URL`, or a public URL without `https`. Correct `.env` and start again.

## Login fails or loops

- **`Login failed, please try again.`** Look for `OIDC callback failed` in the frontend log. The entry contains the reason Keycloak gave.
- **Keycloak reports an invalid redirect URI.** The realm was generated for another domain. In the client `sjodur-web`, set the redirect URI to `https://<SJODUR_DOMAIN>/auth/callback`. Running `render-realm.sh` again does not change a realm that already exists.
- **`Login is temporarily unavailable.`** The frontend server cannot reach Keycloak. Check the DNS record of `SJODUR_AUTH_DOMAIN` and that it is reachable from inside the container.

## The backend answers every signed-in request with 401

The backend log says `The iss claim is not valid`: `SJODUR_OIDC_ISSUER` of the backend differs from the issuer in the token. It has to equal Keycloak's `KC_HOSTNAME` followed by `/realms/sjodur`, character by character.

## Caddy gets no certificate

The DNS record does not point at the host yet, or port 80 is blocked. The ACME HTTP challenge needs both.

## Keycloak is unhealthy for minutes on the first start

The delay is normal while it initialises its database and imports the realm. The health check allows 90 seconds before it starts counting failures.
