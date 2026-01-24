# Fly Postgres Setup (sentinel-api-db)

This fixes the **sentinel-api-db** “Actions required: Your app hasn’t been deployed yet” message and wires Postgres to **sentinel-api**.

---

## What’s going on

- **sentinel-api** – Your backend app. Deploys from this repo. ✅  
- **sentinel-api-db** – A Postgres app that was created but never properly set up. It shows “hasn’t been deployed yet” because it’s a placeholder, not a real Postgres cluster.

Fix: remove the broken app, create a real Fly Postgres cluster with the same name, then attach it to **sentinel-api**. That sets `DATABASE_URL` on **sentinel-api** automatically.

---

## Option A: Run the script (easiest)

From the project root:

```bash
./scripts/setup-fly-postgres.sh
```

You’ll need:

- [Fly CLI](https://fly.io/docs/hands-on/install-flyctl/) installed
- Logged in: `fly auth login`
- **sentinel-api** app already exists (you’ve deployed it at least once)

The script will:

1. Destroy the existing **sentinel-api-db** app (if present).
2. Create a new Postgres cluster named **sentinel-api-db** in `iad`, 10 GB volume.
3. Attach it to **sentinel-api** with `--database-name sentinel` and set `DATABASE_URL`.
4. Remind you to run migrations.

---

## Option B: Manual commands

Run these in order.

### 1. Destroy the broken app

```bash
fly apps destroy sentinel-api-db --yes
```

### 2. Create a Postgres cluster

```bash
fly postgres create \
  --name sentinel-api-db \
  --region iad \
  --volume-size 10 \
  --vm-size shared-cpu-1x \
  --initial-cluster-size 1
```

Use `--yes` when prompted. When it’s done, the **sentinel-api-db** app will exist and be running.

### 3. Attach Postgres to sentinel-api

```bash
fly postgres attach sentinel-api-db \
  --app sentinel-api \
  --database-name sentinel \
  --variable-name DATABASE_URL \
  --yes
```

This creates a `sentinel` database, a user, and sets **DATABASE_URL** as a secret on **sentinel-api**.

### 4. Run migrations

Either use a one-off machine, or run migrations locally with the prod `DATABASE_URL`:

```bash
# Get DATABASE_URL from Fly (for migrations)
fly ssh console -a sentinel-api -C "printenv DATABASE_URL"
# Or: fly secrets list -a sentinel-api  (shows names, not values)

# Then run migrations locally with that URL:
DATABASE_URL="postgresql://..." npm run db:migrate
npm run db:seed
```

Or use a Fly console:

```bash
fly ssh console -a sentinel-api
# Inside the console:
cd /app && node server/db/migrate.js && node server/db/seed.js
exit
```

---

## After setup

- **sentinel-api-db** – Postgres cluster. No Dockerfile or deploy from repo; it’s managed by Fly.
- **sentinel-api** – Has `DATABASE_URL` secret. Uses **sentinel-api-db** for the database.

You can confirm:

```bash
fly secrets list -a sentinel-api   # should include DATABASE_URL
fly status -a sentinel-api-db     # should show running
```

---

## If you use an external database instead

If you use Supabase, Neon, RDS, etc.:

1. **Delete** the Fly Postgres app:  
   `fly apps destroy sentinel-api-db --yes`
2. **Set** `DATABASE_URL` on **sentinel-api** yourself:  
   `fly secrets set DATABASE_URL="postgresql://user:pass@host:5432/sentinel" -a sentinel-api`

No need to run `fly postgres create` or `attach` in that case.
