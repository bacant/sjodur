# Change the Keycloak realm

The realm exists in two files: `infra/keycloak/realm-sjodur.json` for development and `deploy/compose/keycloak/realm-sjodur.template.json` for deployments. Keycloak imports its file only while the realm does not exist yet.

## Change the development realm

1. Edit `infra/keycloak/realm-sjodur.json`.

   Do not replace the file with an export from the admin console. A partial export leaves out the test users and masks the client secret.

2. Remove the Keycloak container:

   ```bash
   docker compose -f infra/docker-compose.yml rm -sf keycloak
   ```

3. Delete its volume. This discards everything you changed in the local admin console:

   ```bash
   docker volume rm infra_keycloak-data
   ```

4. Start Keycloak again, which imports the file:

   ```bash
   docker compose -f infra/docker-compose.yml up -d
   ```

5. Sign in as `anna` on <http://localhost:3000>. The user ids are new, so older sessions no longer match.

A test user needs the realm role `offline_access`. Without it, Keycloak rejects the login with `Offline tokens not allowed for the user or client`. Users created in the admin console get the role by default.

## Carry the change over to deployments

1. Make the same change in `deploy/compose/keycloak/realm-sjodur.template.json`.
2. In installations that already run, repeat the change by hand in the admin console. A new realm file has no effect there.
3. Update [Authentication](../reference/authentication.md) if clients, roles or lifetimes changed.
