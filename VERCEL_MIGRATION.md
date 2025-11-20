# Vercel Migration Guide for Colorsphere

Complete step-by-step guide to deploy Colorsphere on Vercel.

## Prerequisites

- [x] GitHub repository with latest code (already done)
- [ ] Vercel account (sign up at https://vercel.com)
- [ ] Environment variables ready (from `.env` file)

---

## Step 1: Sign Up for Vercel

1. Go to https://vercel.com
2. Click **"Sign Up"**
3. Choose **"Continue with GitHub"**
4. Authorize Vercel to access your GitHub repositories

---

## Step 2: Import Your Project

### Option A: Via Vercel Dashboard (Recommended)

1. After logging in, click **"Add New..."** → **"Project"**
2. Find your repository: `therealdansickles/colorsphere-love`
3. Click **"Import"**

### Option B: Via Vercel CLI (Advanced)

```bash
# Install Vercel CLI globally
npm i -g vercel

# Login to Vercel
vercel login

# Deploy from project directory
cd /Users/dansickles/Desktop/colorsphere-love
vercel
```

---

## Step 3: Configure Project Settings

Vercel will auto-detect your Vite project. Verify these settings:

| Setting | Value |
|---------|-------|
| **Framework Preset** | Vite |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Install Command** | `npm install` |
| **Node Version** | 18.x (or latest) |

**✅ These should be automatically detected - no changes needed!**

---

## Step 4: Add Environment Variables

In the Vercel dashboard (during import or after):

1. Scroll to **"Environment Variables"** section
2. Add each variable from your `.env` file:

### Required Variables

```bash
# Supabase
VITE_SUPABASE_URL=https://delyvpewxnxfhkystmfi.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Privy
VITE_PRIVY_APP_ID=your_privy_app_id

# Any other VITE_ prefixed variables from your .env
```

**Important Notes:**
- Only variables starting with `VITE_` are exposed to the browser
- Add each variable separately (Name + Value)
- Select **"Production"**, **"Preview"**, and **"Development"** for all
- Don't share the actual values publicly!

---

## Step 5: Deploy

1. Click **"Deploy"** button
2. Wait 1-3 minutes for build to complete
3. Vercel will show you the live URL: `https://colorsphere-love.vercel.app`

---

## Step 6: Configure Custom Domain (colorsphere.xyz)

### If you own colorsphere.xyz:

1. In Vercel dashboard, go to your project
2. Click **"Settings"** → **"Domains"**
3. Click **"Add Domain"**
4. Enter: `colorsphere.xyz` and `www.colorsphere.xyz`
5. Vercel will show you DNS records to add

### DNS Configuration

Add these records to your domain provider (e.g., Namecheap, Cloudflare):

**For apex domain (colorsphere.xyz):**
```
Type: A
Name: @
Value: 76.76.21.21
```

**For www subdomain:**
```
Type: CNAME
Name: www
Value: cname.vercel-dns.com
```

**Verification (recommended):**
```
Type: TXT
Name: _vercel
Value: [Vercel will provide this]
```

### Wait for DNS propagation
- Can take 5 minutes to 48 hours
- Usually works within 15-30 minutes
- Check status in Vercel dashboard

---

## Step 7: Enable Automatic Deployments

**Already enabled by default!** Every push to `main` branch will:

1. Trigger automatic build
2. Deploy to production
3. Update https://colorsphere.xyz
4. Keep previous deployments for rollback

### Preview Deployments

Every pull request gets its own preview URL:
- Unique URL per PR
- Test changes before merging
- Share with collaborators

---

## Step 8: Configure Build Settings (Optional)

### Speed up builds with caching

Vercel automatically caches:
- ✅ `node_modules`
- ✅ Build artifacts
- ✅ Framework output

No additional configuration needed!

### Build logs

View detailed logs at:
- Dashboard → Your Project → Deployments → [Latest] → Building

---

## Step 9: Update Privy Dashboard (if needed)

If Privy has domain restrictions:

1. Go to https://dashboard.privy.io
2. Add new allowed domains:
   - `colorsphere.xyz`
   - `www.colorsphere.xyz`
   - `*.vercel.app` (for preview deployments)

---

## Step 10: Test Your Deployment

### Checklist

- [ ] Visit your Vercel URL (https://colorsphere-love.vercel.app)
- [ ] Test wallet connection (Privy should work)
- [ ] Test Soulbound minting (Base Sepolia)
- [ ] Test phrase registration
- [ ] Verify 3D particle visualization renders
- [ ] Check mobile responsiveness
- [ ] Test on different browsers

### If something breaks:

1. Check **build logs** in Vercel dashboard
2. Verify **environment variables** are set
3. Check **browser console** for errors
4. Review **Network tab** for failed requests

---

## Bonus: Advanced Features

### Analytics

Vercel provides free analytics:
- **Web Vitals** - Core web metrics
- **Audience** - Geographic insights (paid)
- Enable in: Project Settings → Analytics

### Preview Comments

Enable for team collaboration:
- Comments on preview deployments
- Visual feedback on designs
- Enable in: Project Settings → Git → Preview Comments

### Edge Config (Advanced)

Store configuration globally on the edge:
- Feature flags
- A/B testing
- Dynamic config without redeploying

---

## Troubleshooting

### Build fails

**Check build logs:**
1. Vercel Dashboard → Deployments → [Failed build]
2. Look for error messages
3. Common issues:
   - Missing environment variables
   - TypeScript errors
   - Dependency conflicts

**Solution:**
```bash
# Test build locally first
npm run build

# If it works locally, check:
# - Environment variables in Vercel
# - Node version matches (18.x recommended)
```

### Environment variables not working

**Verify:**
- Variables start with `VITE_` prefix
- Added to all environments (Production, Preview, Development)
- Deployment happened AFTER adding variables (redeploy if needed)

**Force redeploy:**
- Dashboard → Deployments → ⋯ (three dots) → Redeploy

### Domain not working

**Check:**
- DNS records are correct (use https://dnschecker.org)
- SSL certificate provisioned (can take 5-10 minutes)
- Wait for DNS propagation (up to 48 hours, usually faster)

**Debug:**
```bash
# Check DNS
dig colorsphere.xyz

# Should show Vercel IP: 76.76.21.21
```

### Wallet connection fails

**Privy domains:**
- Add Vercel domains to Privy dashboard
- Include `*.vercel.app` for preview deployments
- Check browser console for CORS errors

---

## Migration Checklist

Before going live:

- [ ] Deploy successfully to Vercel
- [ ] Test all core features
- [ ] Configure custom domain
- [ ] Update Privy allowed domains
- [ ] Test wallet connections
- [ ] Test smart contract interactions
- [ ] Verify Supabase connections
- [ ] Check mobile/desktop responsiveness
- [ ] Update any hardcoded URLs in code
- [ ] Monitor first deployment for errors
- [ ] Set up Vercel notifications (Settings → Notifications)

---

## Useful Commands

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy from local (for testing)
vercel

# Deploy to production
vercel --prod

# View logs
vercel logs [deployment-url]

# List deployments
vercel ls

# Environment variables
vercel env ls
vercel env add VITE_NEW_VAR
vercel env rm VITE_OLD_VAR
```

---

## Support

- **Vercel Docs:** https://vercel.com/docs
- **Vite + Vercel:** https://vercel.com/docs/frameworks/vite
- **Vercel Discord:** https://vercel.com/discord

---

## Next Steps After Migration

1. **Monitor Performance**
   - Check Vercel Analytics
   - Monitor Web Vitals
   - Watch build times

2. **Set Up Monitoring**
   - Enable deployment notifications
   - Set up error tracking (Sentry, LogRocket)
   - Monitor smart contract calls

3. **Optimize**
   - Enable Vercel Speed Insights
   - Optimize bundle size
   - Lazy load routes

4. **Team Collaboration**
   - Invite team members to Vercel project
   - Set up preview deployments
   - Enable deployment comments

---

**Ready to deploy? Start with Step 1!** 🚀
