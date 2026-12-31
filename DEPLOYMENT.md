# Deployment Guide

This portfolio is designed to be deployed on:
- **Frontend**: [Vercel](https://vercel.com) (free tier)
- **Backend**: [Render](https://render.com) (free tier)
- **Database**: [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (free tier)

## Prerequisites

1. GitHub account (already have it)
2. Vercel account (free, linked to GitHub)
3. Render account (free)
4. MongoDB Atlas account (free)

---

## Step 1: Set Up MongoDB Atlas

### 1.1 Create a MongoDB Atlas Account
- Go to https://www.mongodb.com/cloud/atlas
- Sign up with your email or GitHub
- Create a new organization and project

### 1.2 Create a Free Cluster
- Click "Create" for a new cluster
- Select **M0 (free tier)**
- Choose your preferred region
- Click "Create Cluster" (takes 2-3 minutes)

### 1.3 Create Database User
- In the left sidebar, go to **Security > Database Access**
- Click **Add New Database User**
- Username: `admin`
- Password: Generate a strong password, copy it
- Database User Privileges: **Atlas Admin**
- Click **Add User**

### 1.4 Whitelist IP Address
- Go to **Security > Network Access**
- Click **Add IP Address**
- Select **Allow Access from Anywhere** (0.0.0.0/0)
- Click **Confirm**

### 1.5 Get Connection String
- Click "Connect" on your cluster
- Select "Drivers" (Node.js)
- Copy the connection string
- Replace `<password>` with your database user password
- Save this as `MONGODB_URI`

**Format**: `mongodb+srv://[username]:[password]@[cluster].mongodb.net/portfolio?retryWrites=true&w=majority`

Store this securely in Render's environment variables (never commit to Git).

---

## Step 2: Deploy Backend on Render

### 2.1 Push to GitHub
Make sure your portfolio is pushed to GitHub with all the latest changes:
```bash
cd C:\Users\Admin\Desktop\portfoloio
git add .
git commit -m "Ready for deployment"
git push origin main
```

### 2.2 Create Render Web Service
- Go to https://render.com
- Sign up with GitHub
- Click **New +** > **Web Service**
- Select your **Portfolio** repository
- The repository's root `render.yaml` configures the service to use `server/` as its root directory and starts it with `npm start`. For a manually configured service, set **Root Directory** to `server`, **Build Command** to `npm ci`, and **Start Command** to `npm start` (not `npm run dev`).
- Configure:
  - **Name**: `portfolio-server` (or any name)
  - **Environment**: `Node`
  - **Plan**: Free (select this)

### 2.3 Set Environment Variables
In the Render dashboard, add these environment variables:

| Variable | Value |
|----------|-------|
| `MONGODB_URI` | Your MongoDB Atlas connection string (from step 1.5) |
| `JWT_SECRET` | Generate a random string (e.g., using https://generate-random.org/) |
| `GITHUB_TOKEN` | A GitHub fine-grained token with public repository read access |
| `GITHUB_USERNAME` | `NikhilTyagigg` |
| `ADMIN_EMAIL` | `admin@portfolio.local` |
| `ADMIN_PASSWORD` | Create a strong password |
| `CLIENT_URL` | Your Vercel frontend URL (from step 3) |

Render supplies `PORT` automatically; do not set it manually. `MONGODB_URI` is required for the server to start. If it is missing or the database cannot be reached, check the Render logs and the Atlas network access and connection-string settings.

⚠️ **Never commit secrets to Git** — use Render's dashboard to set environment variables.

### 2.4 Deploy
- Click **Create Web Service**
- Render will build and deploy automatically
- Wait for the green "Live" status
- Save your backend URL (e.g., `https://portfolio-server.onrender.com`)

> **Note**: Free tier services on Render spin down after 15 minutes of inactivity. First request will take 30 seconds.

---

## Step 3: Deploy Frontend on Vercel

### 3.1 Import Project to Vercel
- Go to https://vercel.com
- Click **Add New** > **Project**
- Select your **Portfolio** repository from GitHub
- Click **Import**

### 3.2 Configure Build Settings
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`
- Root Directory: `./client` (or set manually if not detected)

### 3.3 Set Environment Variables
In the Vercel dashboard, under **Settings > Environment Variables**, add:

```
VITE_API_URL=https://portfolio-server.onrender.com/api
```

### 3.4 Deploy
- Click **Deploy**
- Wait for build and deployment (2-3 minutes)
- Your portfolio will be live at a Vercel URL
- You can add a custom domain if desired

---

## Multi-user Portfolio Builder

The builder is an additive, independent feature. Production builds enable its UI and the Render blueprint enables its API. It does not change `/`, existing admin authentication, or existing portfolio collections. It stores accounts and profile data only in a new MongoDB `builderportfolios` collection. Builder tokens use a separate signing key derived from `JWT_SECRET` and are not accepted by the existing admin APIs.

The frontend flag is in `client/.env.production`; set `VITE_PORTFOLIO_BUILDER_ENABLED=false` in the Vercel project environment to override and disable it. The backend flag is defined in `render.yaml`; set `PORTFOLIO_BUILDER_ENABLED=false` in Render to override and disable the API.

To test it in a preview environment, back up the database first and set both flags to `true` in that preview. When enabled, the app exposes `/register`, `/login`, `/dashboard`, and public pages at `/portfolio/:username`. Set both flags to `false` (or remove the frontend production file and Render blueprint entry) to disable the feature. Existing portfolio pages and data remain available.

When enabled, the app exposes `/register`, `/login`, `/dashboard`, and public pages at `/portfolio/:username`. Set the client and server flags back to `false` (or remove them) to disable the feature. Existing portfolio pages and data remain available.

Publishing stores versioned drafts, published snapshots, and resume files in MongoDB; public portfolio reads use only the published snapshot. The Vercel rewrites in the repository-root and client-root `vercel.json` files send crawler/social-preview requests to the backend SEO endpoint while normal visitors receive the interactive SPA, regardless of the configured Vercel project root. If the Render service URL changes, update both rewrite destinations. Set Render `CLIENT_URL` to the canonical Vercel origin and set Vercel `VITE_API_URL` to the backend `/api` URL so publish URLs, browser API calls, and SEO canonical links use the deployed hosts.

### Backup and rollback

1. Before enabling the feature against a database, create and verify a MongoDB Atlas snapshot/export. Do not apply a migration: the builder creates only its new collection and indexes.
2. Test using a preview deployment and preferably a separate database before promoting this branch to production.
3. To roll back the code, disable both flags and redeploy the prior app version. This does not remove builder records or affect existing collections.
4. If recovery is needed, restore a snapshot to a separate database/cluster and selectively recover `builderportfolios`; do not restore over the live database or drop collections.

---

## Step 4: Update Configuration

⚠️ **Important**: Never commit secrets to Git. Set all environment variables directly in the Render and Vercel dashboards.

### For Render Backend Environment Variables:
Use Render's dashboard to set all sensitive values. Do not create `.env` files in Git.

### For Vercel Frontend:
```env
VITE_API_URL=https://your-render-backend-url.onrender.com/api
```

The `client/.env.production` file enables the frontend builder for Vercel production builds. Confirm the Vercel root directory is `client`. Render's blueprint enables the API using `PORTFOLIO_BUILDER_ENABLED=true`. Override either setting to `false` in its hosting dashboard to roll back the feature without removing user data.

---

## Step 5: Test the Live Portfolio

1. Visit your Vercel frontend URL
2. Test the GitHub dashboard (should show live data)
3. Go to **Admin** page
4. Log in with:
   - Email: `admin@portfolio.local`
   - Password: (the one you set in Render)
5. Upload a resume PDF
6. Visit the **Resume** page to verify it displays

---

## Troubleshooting

### Backend won't start on Render
- Check logs: Go to Render dashboard > Logs
- Common issues:
  - The service is using the wrong root directory or `npm run dev`; use root directory `server` and start command `npm start`.
  - MongoDB connection string invalid
  - Missing environment variables
  - Node version mismatch

### Frontend can't reach backend
- Verify `VITE_API_URL` is set correctly in Vercel
- Check backend is running (green status on Render)
- Open browser DevTools > Network > check API requests

### Admin login fails
- Verify `JWT_SECRET` is set in Render
- Check MongoDB database exists and is accessible
- Try the direct API test: `curl https://portfolio-server.onrender.com/api/health`

---

## Maintenance

### Update Production Code
```bash
cd C:\Users\Admin\Desktop\portfoloio
git add .
git commit -m "Your changes"
git push origin main
```
Vercel and Render will automatically rebuild and redeploy.

### Monitor Performance
- Vercel: Dashboard shows build times and analytics
- Render: Dashboard shows uptime and resource usage
- MongoDB Atlas: Monitor your database usage (free tier: 512MB)

---

## Next Steps

1. Follow the steps above to deploy
2. Share your live portfolio URL with others
3. Update your resume with the portfolio link
4. Monitor the live site for any issues

**Happy deploying! 🚀**
