# Back up and restore

The `backup` service dumps both databases into the volume `backups`, one directory per run. Interval and retention are set by `BACKUP_INTERVAL_SECONDS` and `BACKUP_KEEP_DAYS` in `.env`. Run all commands in `deploy/compose/` on the host.

## Check that backups are made

```bash
docker compose logs --tail 5 backup
```

```bash
docker compose exec backup ls /backups
```

## Copy backups off the host

A backup on the same disk does not survive the loss of the machine. Copy the directory out of the volume and hand it to restic, rclone or an object store:

```bash
docker compose cp backup:/backups ./backups-copy
```

The dumps contain financial and account data. Store them encrypted.

## Restore

A restore replaces the current content of both databases.

1. On a new host, follow [Deploy to a host](deploy-to-a-host.md) up to step 3, with the **same** `.env` as before. Start only the database and the backup service:

   ```bash
   docker compose up -d postgres backup
   ```

   and copy the backup into the volume, with the name of its directory in place of `STAMP`:

   ```bash
   docker compose cp ./backups-copy/STAMP backup:/backups/STAMP
   ```

2. On an existing host, stop everything that writes to the databases:

   ```bash
   docker compose stop frontend backend keycloak
   ```

3. Restore both databases:

   ```bash
   docker compose exec backup pg_restore -d sjodur --clean --if-exists /backups/STAMP/sjodur.dump
   ```

   ```bash
   docker compose exec backup pg_restore -d keycloak --clean --if-exists /backups/STAMP/keycloak.dump
   ```

4. Start everything:

   ```bash
   docker compose up -d
   ```

You do not need `globals.sql` for this: the first start of PostgreSQL creates both roles with the passwords from `.env`. The file is there for restoring into a server that was not set up by this compose file.

Try a restore once before you depend on it.
