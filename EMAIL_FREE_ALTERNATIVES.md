# Free Email Setup Alternatives (No MS365 Needed!)

Got scammed with GoDaddy M365? Here are **free, professional alternatives** with better deliverability.

## 🏆 Option 1: Resend (RECOMMENDED)

**Why Resend?**
- ✅ Free: 3,000 emails/month, 100/day
- ✅ Built for developers (super easy)
- ✅ Excellent deliverability
- ✅ Modern, clean API
- ✅ No credit card required
- ✅ Perfect for transactional emails

### Setup (5 minutes)

1. **Sign up**: https://resend.com/signup
2. **Add your domain** (sentinel-agency.com)
3. **Add DNS records** (they show you exactly what to add)
4. **Get API key**

### Configuration

**Environment variables:**
```bash
# Option A: Use Resend API directly (recommended)
RESEND_API_KEY=re_xxxxxxxxxxxx
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>

# Option B: Use Resend SMTP
SMTP_HOST=smtp.resend.com
SMTP_PORT=587
SMTP_USER=resend
SMTP_PASS=re_xxxxxxxxxxxx  # Your API key
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>
```

**Using the API (better than SMTP):**

I'll create a Resend adapter below that handles this automatically.

---

## 🥈 Option 2: Postmark

**Why Postmark?**
- ✅ Free: 100 emails/month
- ✅ Purpose-built for transactional emails
- ✅ Industry-leading deliverability
- ✅ Beautiful analytics

### Setup

1. **Sign up**: https://postmarkapp.com/
2. **Add sender signature** (your domain)
3. **Verify domain** (add DNS records)
4. **Get server token**

### Configuration

```bash
# Option A: Postmark API (recommended)
POSTMARK_SERVER_TOKEN=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>

# Option B: Postmark SMTP
SMTP_HOST=smtp.postmarkapp.com
SMTP_PORT=587
SMTP_USER=your-server-token
SMTP_PASS=your-server-token  # Same as user
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>
```

---

## 🥉 Option 3: SendGrid (Twilio)

**Why SendGrid?**
- ✅ Free: 100 emails/day (3,000/month)
- ✅ Proven at scale
- ✅ Good reputation
- ✅ Part of Twilio ecosystem

### Setup

1. **Sign up**: https://signup.sendgrid.com/
2. **Verify sender** (your email or domain)
3. **Create API key**
4. **Add DNS records** for domain authentication

### Configuration

```bash
# Option A: SendGrid API (recommended)
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>

# Option B: SendGrid SMTP
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx  # Your API key
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>
```

---

## 🆓 Option 4: Gmail SMTP (Simplest)

**Why Gmail?**
- ✅ Completely free
- ✅ No signup needed (if you have Gmail)
- ✅ Works immediately
- ✅ Good for moderate volume

### Setup

1. **Enable 2FA** on your Gmail account
2. **Create App Password**: https://myaccount.google.com/apppasswords
3. **Use that password** (not your regular password)

### Configuration

```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password  # 16-character app password
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>  # Can use any name
```

**Note**: Gmail will show "via gmail.com" in recipient's inbox, but for transactional emails this is fine.

---

## 📧 Without Your Own Domain

If you don't own sentinel-agency.com or want to skip DNS setup:

### Use Gmail (Immediate)
```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=youremail@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM=Sentinel <youremail@gmail.com>
```

### Use Resend's Free Domain
```bash
RESEND_API_KEY=re_xxxxxxxxxxxx
EMAIL_FROM=Sentinel <onboarding@resend.dev>  # Free domain provided
```

---

## 🎯 Recommendations

| Scenario | Best Choice | Free Tier | Setup Time |
|----------|-------------|-----------|------------|
| **Production app, want best deliverability** | Resend | 3,000/month | 10 min |
| **Small volume, maximum quality** | Postmark | 100/month | 10 min |
| **Already using Twilio** | SendGrid | 3,000/month | 15 min |
| **Quick testing, no domain** | Gmail | Unlimited* | 5 min |

*Gmail has informal limits ~500/day

---

## 🚀 Quick Start with Resend (RECOMMENDED)

### 1. Sign Up
Go to https://resend.com/signup - no credit card required

### 2. Add Your Domain (Optional but Recommended)
- Go to Domains → Add Domain
- Add these DNS records to your domain registrar:

```
Type: TXT
Name: @
Value: [they'll give you this]

Type: CNAME  
Name: resend._domainkey
Value: [they'll give you this]
```

### 3. Get API Key
- Go to API Keys → Create API Key
- Copy the key (starts with `re_`)

### 4. Configure Sentinel
```bash
# Add to .env (local)
RESEND_API_KEY=re_xxxxxxxxxxxx
EMAIL_FROM=Sentinel Agency <noreply@sentinel-agency.com>

# Or for Fly.io (production)
fly secrets set \
  RESEND_API_KEY=re_xxxxxxxxxxxx \
  EMAIL_FROM="Sentinel Agency <noreply@sentinel-agency.com>" \
  -a sentinel-api
```

### 5. Test It
```bash
node scripts/test-email.js
```

Done! Your emails will now have excellent deliverability.

---

## 💡 Pro Tips for Avoiding Spam

### 1. DNS Records (Critical)
Even with these services, add these DNS records:

**SPF Record** (TXT):
```
v=spf1 include:_spf.resend.com ~all
```
(Change `resend.com` based on provider)

**DMARC Record** (TXT at _dmarc):
```
v=DMARC1; p=none; rua=mailto:dmarc@sentinel-agency.com
```

### 2. Email Content Best Practices
- ✅ Always include unsubscribe link
- ✅ Use plain text + HTML (both)
- ✅ Avoid spam words: "FREE!!!", "ACT NOW", etc.
- ✅ Consistent From address
- ✅ Proper subject lines (not all caps)

### 3. Warm Up Your Domain
- Start with low volume (10-20/day)
- Gradually increase over 2 weeks
- Monitor bounce rates

### 4. Authentication
All recommended services handle DKIM automatically!

---

## 🔧 I'll Update Your Code

I'll create an email service adapter that works with all these providers, so you just need to set the env vars and it'll work automatically.

---

## ❓ Which Should You Choose?

**For Sentinel, I recommend:**

1. **Start with Resend** - Best free tier, excellent deliverability
2. **Backup with Gmail** - Use for testing/development
3. **Upgrade to Postmark** - When you need guaranteed delivery (later)

**Cost comparison at scale:**

| Service | Free Tier | After Free | Best For |
|---------|-----------|------------|----------|
| Resend | 3,000/month | $20/50k | Growing startups |
| Postmark | 100/month | $10/10k | Quality over quantity |
| SendGrid | 3,000/month | $20/50k | High volume |
| Gmail | ~500/day | N/A | Development |

---

## 🎬 Next Steps

1. **Pick a provider** (I suggest Resend)
2. **Sign up** (no credit card needed)
3. **Get API key/credentials**
4. **Run the setup script** I'm about to create
5. **Test it**: `node scripts/test-email.js`

Ready to set up? Tell me which provider you want and I'll configure it for you!
