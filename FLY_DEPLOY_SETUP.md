# Fly.io Deploy Setup (GitHub Actions)

This project deploys the **sentinel-api** backend to Fly.io on every push to `main`.  
Failures are usually caused by a missing or wrong **FLY_API_TOKEN**. Use this guide to fix it.

---

## 1. Use a **Deploy Token** (required)

You must use an **app-scoped deploy token**, not a Personal Auth Token.

| Token type | Command | Use for GitHub Actions? |
|------------|---------|--------------------------|
| **Deploy token** | `fly tokens create deploy` | ✅ **Yes** |
| Personal auth token | `fly auth token` | ❌ No (short-lived, too broad) |

---

## 2. Create the deploy token

From your **project root** (where `fly.toml` lives):

```bash
# Install Fly CLI if needed: https://fly.io/docs/hands-on/install-flyctl/
fly auth login   # Log in once with your Fly account

# Create a deploy token for sentinel-api (long-lived)
fly tokens create deploy -a sentinel-api -x 999999h
```

**Important:** Copy the **entire** output, including:

- The `FlyV1` prefix
- The space after `FlyV1`
- The rest of the token

Example format: `FlyV1 abcd1234...` (you’ll see a long string).

---

## 3. Add it as a GitHub Secret

1. Open your repo on GitHub → **Settings** → **Secrets and variables** → **Actions**.
2. Click **New repository secret**.
3. **Name:** `FLY_API_TOKEN` (exactly).
4. **Value:** Paste the full token (including `FlyV1` and the space).  
   - No trailing newlines or spaces.  
   - Don’t add quotes.

---

## 4. Trigger a deploy

Push to `main` (or re-run the **Fly Deploy** workflow from the **Actions** tab).

The workflow will:

1. **Verify Fly token and app access** – runs `flyctl status -a sentinel-api`.  
   If this fails, the token is missing, wrong, or for the wrong app.
2. **Deploy to Fly** – builds and deploys using `fly.toml`.

---

## 5. If it still fails

### "FLY_API_TOKEN is not set"

- Add the secret (step 3).  
- Name must be exactly `FLY_API_TOKEN`.

### "unauthorized" / "not allowed" / auth errors

- Create a **new** deploy token: `fly tokens create deploy -a sentinel-api -x 999999h`.
- Update the `FLY_API_TOKEN` secret with the new value (full token including `FlyV1`).
- Avoid `fly auth token`; use only deploy tokens for Actions.

### "Could not find App" / app not found

- Confirm the app name in `fly.toml` is `sentinel-api`.
- Ensure the deploy token was created for that app:  
  `fly tokens create deploy -a sentinel-api ...`.

### "sentinel-api-db" / "Your app hasn't been deployed yet"

- **sentinel-api-db** is a Postgres app. That message means it was created but never set up.
- Fix it: run `./scripts/setup-fly-postgres.sh` from the project root (see [FLY_POSTGRES_SETUP.md](./FLY_POSTGRES_SETUP.md)).
- That script destroys the broken app, creates a real Fly Postgres cluster, attaches it to **sentinel-api**, and sets `DATABASE_URL`.

### Other errors

- Check the **Actions** run logs for the failing step.
- Ensure the app exists: `fly apps list` (when logged in) and/or `fly status -a sentinel-api`.

---

## 6. Summary

| What | Value |
|------|--------|
| Token type | Deploy token (`fly tokens create deploy`) |
| App name | `sentinel-api` |
| GitHub secret name | `FLY_API_TOKEN` |
| Token format | Full string including `FlyV1 ` prefix |

Once `FLY_API_TOKEN` is set correctly, pushes to `main` should deploy successfully.
