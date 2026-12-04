# Render Deployment Guide: EmergencyPass Unified Web Service

This guide provides the exact configuration required to deploy **EmergencyPass** as **ONE unified Web Service** on [Render](https://render.com).

---

## 1. Web Service Configuration Summary

In your Render Dashboard, click **New +** &rarr; **Web Service**, connect your GitHub/GitLab repository, and configure the following parameters:

| Configuration Field | Value | Notes |
| :--- | :--- | :--- |
| **Name** | `emergency-pass` | Or your preferred service name |
| **Region** | `Frankfurt` / `Oregon` / `Singapore` | Choose closest to target audience |
| **Branch** | `main` | Production branch |
| **Root Directory** | *(leave blank)* | Defaults to repository root |
| **Environment** | `Node` | Node.js runtime |
| **Build Command** | `npm install --save-exact && npm run build` | Builds shared types, server, and client |
| **Start Command** | `npm start` | Auto-seeds DB if empty, launches unified service |
| **Plan Type** | `Free` or `Starter` | Works on both free tier and persistent instances |

---

## 2. Required Environment Variables

Add these under the **Environment Variables** tab in your Render service settings:

| Key | Example Value | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Enables production optimizations, secure cookies, and strict checks |
| `JWT_SECRET` | `4f8c9b2a7e1d5f30e6a8b7c9d0e1f2a3b4c5d6e7f8091a2b3c4d5e6f7a8b9c0d` | **Required.** 64-character random secret used for signing JWTs |
| `PORT` | `10000` | *Optional.* Render sets this automatically; Express listens on `process.env.PORT` |
| `DB_PATH` | `./server/emergency_pass.db` | *Optional.* Set to a persistent disk path (e.g. `/var/data/emergency_pass.db`) if using a Render Persistent Disk |

> [!TIP]
> Generate a cryptographically secure `JWT_SECRET` in your terminal using:
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> ```

---

## 3. Architecture & Operational Details

### Single-Service Unified Architecture
- In production, the Node.js Express server hosts both the REST API, Server-Sent Events stream, and the pre-built React application from `client/dist`.
- Any non-`/api` request automatically serves `client/dist/index.html` (supporting React Router client-side navigation without 404s).

### Reverse Proxy & SSL Handling
- `app.set('trust proxy', 1)` is enabled in Express, ensuring that Render's reverse proxy passes HTTPS protocol headers and client IP addresses correctly.
- Authentication cookies are set with `httpOnly: true`, `secure: true`, and `sameSite: 'lax'`.

### Server-Sent Events (SSE) Streaming
- Streaming responses include `X-Accel-Buffering: no` and `Cache-Control: no-cache, no-transform` headers to prevent reverse proxies from buffering SSE packets.
- The server calls `res.flushHeaders()` immediately and emits a `: keepalive\n\n` heartbeat every 20 seconds to prevent reverse proxy gateway timeouts.

### Database Initialization
- When `npm start` executes, the server checks the SQLite database. If the database is empty or uninitialized, it automatically executes the seed script to populate all Thiruvananthapuram sample hospitals, police stations, commuter road users, and demo accounts.
- If you attach a **Render Persistent Disk** mounted at `/var/data`, define `DB_PATH=/var/data/emergency_pass.db` so the database persists across redeploys.

---

## 4. Verification After Deployment

Once the Render deployment finishes:
1. Navigate to your Render service URL (e.g. `https://emergency-pass.onrender.com`).
2. Verify that the landing page renders with the top `DEMO PROTOTYPE ONLY` banner.
3. Test health check at `https://emergency-pass.onrender.com/api/health` &rarr; returns `{"status":"ok"}`.
4. Log in using any demo account (e.g. `driver@demo.com` / `Demo@1234`).
5. Run the 7-step walkthrough described in `README.md`.
