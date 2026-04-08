# Task Manager App - Deployment Guide

Complete guide to deploy the Task Manager App with MongoDB Atlas, Render, and Vercel.

## Architecture Overview

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│    Frontend     │────▶│    Backend API   │────▶│  MongoDB Atlas  │
│    (Vercel)     │     │    (Render)      │     │    (Free M0)    │
└─────────────────┘     └────────┬─────────┘     └─────────────────┘
                                 │
                                 ▼
                        ┌─────────────────┐
                        │  Render Redis   │
                        │  (Socket.IO)    │
                        └─────────────────┘
```

---

## Prerequisites

- **GitHub Account** - Code pushed to GitHub
- **MongoDB Atlas Account** - [cloud.mongodb.com](https://cloud.mongodb.com) (free)
- **Render Account** - [render.com](https://render.com) (free)
- **Vercel Account** - [vercel.com](https://vercel.com) (free)

## Pre-Deployment Validation

Run the same checks locally that CI runs in `.github/workflows/ci.yml`:

```bash
# Backend
cd backend
npm ci
npm run lint
if find src -type f \( -name '*.test.ts' -o -name '*.spec.ts' \) | grep -q .; then npm test; else echo "No backend tests yet"; fi
npm run build

# Frontend
cd ../frontend
npm ci
npm run lint
npm run build
```

---

## Step 1: MongoDB Atlas Setup

### 1.1 Create a Free Cluster

1. Go to [MongoDB Atlas](https://cloud.mongodb.com) and sign up/log in
2. Click **"Create a Deployment"** → **"M0 Free"**
3. Configure:
   - **Provider**: AWS (or any)
   - **Region**: Oregon (us-west-2) - same as Render
   - **Cluster Name**: `task-manager-app-cluster`
4. Click **"Create Deployment"**

### 1.2 Configure Database Access

1. Go to **Database Access** (left sidebar)
2. Click **"Add New Database User"**
3. Configure:
   - **Authentication**: Password
   - **Username**: `task-manager-app-user`
   - **Password**: Generate or create a strong password (save this!)
   - **Database User Privileges**: Read and write to any database
4. Click **"Add User"**

### 1.3 Configure Network Access

1. Go to **Network Access** (left sidebar)
2. Click **"Add IP Address"**
3. Click **"Allow Access from Anywhere"** (0.0.0.0/0)
   - Required for Render's dynamic IPs
4. Click **"Confirm"**

### 1.4 Get Connection String

1. Go to **Database** → **Connect** (on your cluster)
2. Select **"Connect your application"**
3. Copy the connection string:
   ```
   mongodb+srv://task-manager-app-user:<password>@task-manager-app-cluster.xxxxx.mongodb.net/task-manager-app?retryWrites=true&w=majority
   ```
4. Replace `<password>` with your database user password
5. **Save this connection string** - you'll need it for Render

---

## Step 2: Deploy Backend to Render

### Option A: Blueprint Deployment (Recommended)

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Add deployment configuration"
   git push origin main
   ```

2. **Deploy with Blueprint**
   - Go to [Render Dashboard](https://dashboard.render.com)
   - Click **"New"** → **"Blueprint"**
   - Connect your GitHub repository (`task-manager-app`)
   - Select the `render.yaml` file
   - Review services (Web Service + Redis)
   - Click **"Apply"**

3. **Add MongoDB URI**
   - Once deployed, go to your web service
   - Click **"Environment"** tab
   - Find `MONGODB_URI` and add your Atlas connection string
   - Click **"Save Changes"** (triggers redeploy)

### Option B: Manual Deployment

1. **Create Redis Instance**
   - Dashboard → **"New"** → **"Redis"**
   - Name: `task-manager-app-redis`
   - Region: Oregon
   - Plan: Free
   - Click **"Create Redis"**
   - Copy the **Internal URL**

2. **Create Web Service**
   - Dashboard → **"New"** → **"Web Service"**
   - Connect GitHub repository
   - Configure:
     - **Name**: `task-manager-app-backend`
     - **Region**: Oregon
     - **Branch**: `main`
     - **Root Directory**: `backend`
     - **Runtime**: Node
     - **Build Command**: `npm ci && npm run build`
     - **Start Command**: `npm start`

3. **Add Environment Variables**
   - Click **"Environment Variables"** → **"Add Environment Variable"**
   
   | Key | Value |
   |-----|-------|
   | `NODE_ENV` | `production` |
   | `PORT` | `10000` |
   | `MONGODB_URI` | Your Atlas connection string |
   | `REDIS_URL` | Internal Redis URL from step 1 |
   | `JWT_SECRET` | Generate: `openssl rand -base64 48` |
   | `JWT_REFRESH_SECRET` | Generate: `openssl rand -base64 48` |
   | `JWT_EXPIRES_IN` | `15m` |
   | `JWT_REFRESH_EXPIRES_IN` | `7d` |
   | `CORS_ORIGIN` | Your Vercel frontend URL (add after deploying frontend) |

4. Click **"Create Web Service"**

### 2.3 Get Backend URL

After deployment completes:
- **API URL**: `https://task-manager-app-backend.onrender.com`
- **Health Check**: `https://task-manager-app-backend.onrender.com/health`

---

## Step 3: Deploy Frontend to Vercel

### 3.1 Prepare Environment

Create production environment file:

```bash
# In frontend folder
cp .env .env.production
```

Edit `.env.production`:
```env
VITE_API_URL=https://task-manager-app-backend.onrender.com
VITE_WS_URL=wss://task-manager-app-backend.onrender.com
```

### 3.2 Deploy to Vercel

1. **Install Vercel CLI** (optional)
   ```bash
   npm i -g vercel
   ```

2. **Deploy via CLI**
   ```bash
   cd frontend
   vercel
   ```

3. **Or Deploy via Dashboard**
   - Go to [Vercel Dashboard](https://vercel.com/dashboard)
   - Click **"Add New"** → **"Project"**
   - Import your GitHub repository
   - Configure:
     - **Framework Preset**: Vite
     - **Root Directory**: `frontend`
     - **Build Command**: `npm run build`
     - **Output Directory**: `dist`
   - Add Environment Variables:
     - `VITE_API_URL` = `https://task-manager-app-backend.onrender.com`
     - `VITE_WS_URL` = `wss://task-manager-app-backend.onrender.com`
   - Click **"Deploy"**

### 3.3 Get Frontend URL

After deployment:
- **Frontend URL**: `https://task-manager-app.vercel.app`

---

## Step 4: Update CORS Configuration

After getting your Vercel URL, update the backend:

1. Go to Render Dashboard → Your Web Service → Environment
2. Update `CORS_ORIGIN` with your Vercel URL:
   ```
   https://task-manager-app.vercel.app
   ```
3. Save changes (triggers redeploy)

---

## Step 5: Verify Deployment

### Health Check
```bash
curl https://task-manager-app-backend.onrender.com/health
```

Expected response:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2025-..."
  }
}
```

### WebSocket Test
Open browser console on your frontend and check for:
- `Connected to server` message
- No CORS errors

### Full Test
1. Open your Vercel frontend URL
2. Register a new account
3. Create a workspace
4. Add a task
5. Open in another browser/incognito - verify real-time updates

---

## Environment Variables Summary

### Backend (Render)

| Variable | Description | Required |
|----------|-------------|----------|
| `NODE_ENV` | `production` | ✅ |
| `PORT` | `10000` (Render default) | ✅ |
| `MONGODB_URI` | MongoDB Atlas connection string | ✅ |
| `REDIS_URL` | Render Redis internal URL | ✅ |
| `JWT_SECRET` | Access token secret (32+ chars) | ✅ |
| `JWT_REFRESH_SECRET` | Refresh token secret (32+ chars) | ✅ |
| `JWT_EXPIRES_IN` | Access token expiry (`15m`) | ✅ |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiry (`7d`) | ✅ |
| `CORS_ORIGIN` | Frontend Vercel URL | ✅ |

### Frontend (Vercel)

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_API_URL` | Backend API URL | ✅ |
| `VITE_WS_URL` | Backend WebSocket URL | ✅ |

---

## Troubleshooting

### Backend won't start
- Check Render logs for errors
- Verify `MONGODB_URI` format (must include password)
- Ensure MongoDB Atlas IP whitelist includes `0.0.0.0/0`

### WebSocket connection fails
- Verify `CORS_ORIGIN` matches your frontend URL exactly
- Check browser console for CORS errors
- Ensure using `wss://` (not `ws://`) for production

### Database connection errors
- Verify MongoDB Atlas cluster is running
- Check username/password in connection string
- Ensure database user has read/write permissions

### Slow cold starts (Free tier)
- Render free tier spins down after 15 minutes of inactivity
- First request after idle will be slow (~30 seconds)
- Consider upgrading to paid tier for always-on

---

## Estimated Costs

| Service | Plan | Cost |
|---------|------|------|
| MongoDB Atlas | M0 (Free) | $0/month |
| Render Backend | Free | $0/month |
| Render Redis | Free | $0/month |
| Vercel Frontend | Hobby | $0/month |
| **Total** | | **$0/month** |

Free tier limitations:
- Render: 750 hours/month, sleeps after inactivity
- MongoDB Atlas: 512 MB storage, shared cluster
- Vercel: 100 GB bandwidth/month

---

## Upgrading to Paid Tiers

For production use, consider:

1. **Render Starter** ($7/month): Always-on, no cold starts
2. **MongoDB Atlas M2** ($9/month): Dedicated resources, better performance
3. **Render Redis Pro** ($10/month): Persistence, more memory

---

## Quick Reference

```bash
# Health Check
curl https://task-manager-app-backend.onrender.com/health

# View Render Logs
# Dashboard → Service → Logs

# Redeploy Backend
# Dashboard → Service → Manual Deploy → Deploy latest commit

# View Vercel Logs
vercel logs --follow
```

---

**Last Updated**: 2025  
**Stack**: Node.js + MongoDB + Redis + React + Vite
