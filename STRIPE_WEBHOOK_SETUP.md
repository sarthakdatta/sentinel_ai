# Stripe Webhook Setup (Production)

So subscription events (payment succeeded, canceled, etc.) sync to your app, add a webhook endpoint in Stripe that points to your Fly backend.

## 1. Add endpoint in Stripe

1. Open **[Stripe Dashboard → Developers → Webhooks](_https://dashboard.stripe.com/webhooks_)**.
2. Click **Add endpoint**.
3. **Endpoint URL** (use exactly):
   ```
   https://sentinel-api.fly.dev/api/stripe/webhook
   ```
4. Under **Select events to listen to**, choose:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
5. Click **Add endpoint**.

## 2. Use the signing secret on Fly

1. On the new webhook’s page, open **Signing secret** and click **Reveal**.
2. Copy the value (starts with `whsec_`).
3. If this is a **new** endpoint (different from the one in your `.env`), set it on Fly:
   ```bash
   fly secrets set STRIPE_WEBHOOK_SECRET="whsec_your_signing_secret_here" -a sentinel-api
   ```
   Fly will redeploy; the backend will then use this secret to verify webhook requests.

**Note:** If you added this endpoint in the same Stripe account and same mode (test/live) as your local setup, the signing secret might match your `.env`. The Fly app was configured with the webhook secret from your `.env`. If you create a **new** endpoint in the Dashboard (e.g. for production URL), use that endpoint’s signing secret and run the `fly secrets set` command above.

## 3. Test

- Run a test checkout on sentinel-agency.com and complete payment (use test card `4242 4242 4242 4242` in test mode).
- In Stripe Dashboard → Webhooks → your endpoint, check **Recent deliveries** for successful (200) responses.
