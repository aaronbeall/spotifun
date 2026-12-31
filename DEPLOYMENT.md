# 🚀 MuseVibe Deployment Guide

This guide covers deploying MuseVibe to Vercel, the recommended hosting platform for Next.js applications.

## 📋 Prerequisites

- GitHub repository with MuseVibe code
- MetaBrainz account, with an OAuth application for ListenBrainz sign-in
- Vercel account (free)

## 🎯 Why Vercel?

- ✅ **Perfect for Next.js** - Zero configuration needed
- ✅ **Free tier** - Generous limits for personal projects
- ✅ **Automatic deployments** - Deploys on every git push
- ✅ **Global CDN** - Fast loading worldwide
- ✅ **HTTPS included** - Secure by default
- ✅ **Environment variables** - Secure secret management
- ✅ **Serverless functions** - Handles API routes automatically

## 🚀 Deployment Steps

### Step 1: Prepare Your Repository

Ensure your code is pushed to GitHub:

```bash
git add .
git commit -m "Ready for deployment"
git push origin main
```

### Step 2: Create Vercel Account

1. **Visit**: https://vercel.com
2. **Sign up** with your GitHub account
3. **Authorize** Vercel to access your repositories

### Step 3: Import Project

1. **Click "New Project"** in Vercel dashboard
2. **Find your repository**: `aaronbeall/spotifun`
3. **Click "Import"**

### Step 4: Configure Project

Vercel will auto-detect Next.js settings:

- **Framework Preset**: Next.js ✅
- **Root Directory**: `./` ✅
- **Build Command**: `npm run build` ✅
- **Output Directory**: `.next` ✅
- **Install Command**: `npm install` ✅

**No additional configuration needed!**

### Step 5: Set Environment Variables

Before deploying, add these environment variables in Vercel dashboard:

#### Required Variables:

```
METABRAINZ_CLIENT_ID = your_metabrainz_client_id_here
METABRAINZ_CLIENT_SECRET = your_metabrainz_client_secret_here
METABRAINZ_REDIRECT_URI = https://your-app-name.vercel.app/api/auth/listenbrainz/callback
APP_URL = https://your-app-name.vercel.app
```

Register the MetaBrainz application at https://metabrainz.org/profile/applications and add the same redirect URI there.

#### How to Add Environment Variables:

1. **Go to Project Settings** → **Environment Variables**
2. **Add each variable** with the correct values
3. **Set environment** to "Production" (and Preview if desired)
4. **Save** each variable

### Step 6: Deploy

1. **Click "Deploy"**
2. **Wait for build** (usually 1-2 minutes)
3. **Get your live URL** (e.g., `https://spotifun-abc123.vercel.app`)

### Step 7: Update MetaBrainz App Settings

Once you have your Vercel URL:

1. **Go to**: https://metabrainz.org/profile/applications
2. **Select your app**
3. **Add the redirect URI**:
   ```
   https://your-actual-vercel-url.vercel.app/api/auth/listenbrainz/callback
   ```
4. **Save changes**

### Step 8: Update Environment Variables

Go back to Vercel and update the public URLs:

1. **Project Settings** → **Environment Variables**
2. **Edit** `METABRAINZ_REDIRECT_URI` and `APP_URL`
3. **Update** with your actual Vercel URL
4. **Save** and **redeploy**

## 🔧 Configuration Details

### Environment Variables Explained

| Variable | Purpose | Example |
|----------|---------|---------|
| `METABRAINZ_CLIENT_ID` | Your MetaBrainz OAuth client ID | `your_metabrainz_client_id_here` |
| `METABRAINZ_CLIENT_SECRET` | Your MetaBrainz OAuth client secret | `your_metabrainz_client_secret_here` |
| `METABRAINZ_REDIRECT_URI` | ListenBrainz OAuth callback URL | `https://spotifun.vercel.app/api/auth/listenbrainz/callback` |
| `APP_URL` | Your app's base URL | `https://spotifun.vercel.app` |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL, once the custom domain is live | `https://spotifun.app` |

### MetaBrainz App Requirements

Your MetaBrainz application must have:

- **App Name**: Any name you choose
- **Redirect URIs**: Must match `METABRAINZ_REDIRECT_URI` exactly, including `/api/auth/listenbrainz/callback`

## 🌐 MuseVibe domain migration (planned: musevibe.me)

The brand can ship on the current production domain, `spotifun.app`, before the new domain is configured. Do not change production URLs or redirects until the new domain is ready.

1. Confirm ownership of `musevibe.me` and add `musevibe.me` and `www.musevibe.me` to the existing Vercel project.
2. Set the DNS records specified by Vercel; wait for valid configuration and TLS certificates.
3. In MetaBrainz application settings, rename the display name to MuseVibe and register `https://musevibe.me/api/auth/listenbrainz/callback`. Keep the existing redirect URI registered during the transition.
4. Set production environment variables together and redeploy:
   - `NEXT_PUBLIC_SITE_URL=https://musevibe.me`
   - `APP_URL=https://musevibe.me`
   - `METABRAINZ_REDIRECT_URI=https://musevibe.me/api/auth/listenbrainz/callback`
5. Verify fresh sign-in, the dashboard, share URLs, PWA installation and analytics on the new host.
6. The canonical-host redirect configuration will then direct the old `spotifun.app`, `www.spotifun.app` and `spotifun.vercel.app` hosts to the new canonical origin. Keep the old domains attached to Vercel so old links continue to work.

**Browser data:** A name-only rebrand on the existing origin preserves the existing local storage keys, IndexedDB journal and manifest ID. Moving to a different domain is a separate migration: cookies, consent choices, achievements and other browser-local data are origin-bound and do not transfer automatically. Listeners will need to sign in again. Before cutting over, decide whether to implement an explicit journal export/import or communicate the reset to existing listeners. Do not attempt to transfer authentication cookies between origins.

## 🎉 Post-Deployment

### Automatic Features

Once deployed, Vercel provides:

- ✅ **Automatic HTTPS** - Secure connections
- ✅ **Global CDN** - Fast loading worldwide
- ✅ **Auto-deployments** - Updates on every git push
- ✅ **Custom domains** - Optional custom domain setup
- ✅ **Analytics** - Performance monitoring
- ✅ **Preview deployments** - Test changes before production

### Testing Your Deployment

1. **Visit your Vercel URL**
2. **Click "Connect ListenBrainz"**
3. **Complete the MetaBrainz sign-in**
4. **Verify all features work**:
   - Dashboard loads
   - Stats display correctly
   - Achievements work
   - Rankings show
   - Music profile generates

## 🔍 Troubleshooting

### Common Issues

#### Build Failures
- **Check build logs** in Vercel dashboard
- **Verify all dependencies** are in `package.json`
- **Ensure TypeScript** compiles without errors

#### Environment Variable Issues
- **Double-check variable names** (case-sensitive)
- **Verify values** are correct
- **Ensure variables** are set for Production environment

#### ListenBrainz Authentication Errors
- **Check redirect URI** matches exactly on both Vercel and the MetaBrainz application
- **Confirm** `METABRAINZ_CLIENT_ID`, `METABRAINZ_CLIENT_SECRET`, `METABRAINZ_REDIRECT_URI`, and `APP_URL` are set
- **Redeploy** after changing environment variables

#### Runtime Errors
- **Check browser console** for client-side errors
- **Review Vercel function logs** for server-side errors
- **Test API endpoints** individually

### Debugging Steps

1. **Check Vercel deployment logs**
2. **Verify environment variables** are set
3. **Open `/connect`** and confirm it starts the MetaBrainz sign-in
4. **Check browser network tab** for failed requests
5. **Review serverless function logs**

## 📊 Vercel Free Tier Limits

- **100GB bandwidth** per month
- **100GB-hours** of serverless function execution
- **Unlimited** static deployments
- **Unlimited** personal projects
- **Custom domains** included

## 🔄 Continuous Deployment

### Automatic Deployments

Every time you push to your main branch:

1. **Vercel detects** the push
2. **Builds** your application
3. **Deploys** to production
4. **Notifies** you of success/failure

### Preview Deployments

For pull requests:

1. **Vercel creates** a preview URL
2. **Deploys** the PR branch
3. **Provides** a unique URL for testing
4. **Automatically** cleans up when PR is closed

## 🎯 Next Steps

After successful deployment:

1. **Share your app** with friends
2. **Monitor usage** in Vercel dashboard
3. **Set up custom domain** (optional)
4. **Configure analytics** (optional)
5. **Set up monitoring** (optional)

## 📚 Additional Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [ListenBrainz API](https://listenbrainz.readthedocs.io/)
- [MetaBrainz OAuth](https://metabrainz.org/profile/applications)
- [Vercel Environment Variables](https://vercel.com/docs/concepts/projects/environment-variables)

---

**🎵 Your music analytics app is now live and ready to discover listening habits!**
