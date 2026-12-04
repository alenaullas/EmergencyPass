# EmergencyPass

> **Rapid Safe-Yield Emergency Transit Corridor & Multi-Stakeholder Awareness Mesh**  
> *Prototype Demonstration &bull; Centre: Thiruvananthapuram (8.5241, 76.9366) &bull; Sample Data DEMO*

---

## Statutory Disclaimers

> [!WARNING]
> **DEMO PROTOTYPE ONLY &bull; NOT A REPLACEMENT FOR EMERGENCY SERVICES**  
> This web application is a technological demonstration. It does not replace official emergency numbers (**108 Ambulance / 112 Police**), does not grant legal right-of-way exemptions, and does not alter traffic signal laws.
>
> - **Road-User Advisory:** *"Stay alert and give way only when safe and lawful."*
> - **Police Dispatch Notice:** *"Demo notification. Not a replacement for emergency services."*
> - All sample hospitals, stations, and commuters are simulated demo data labeled **DEMO**.

---

## Features & Architecture

- **Stack:**
  - `client/`: React 18, TypeScript, Vite, Tailwind CSS, React Router, react-leaflet (OpenStreetMap tiles), Lucide icons.
  - `server/`: Node.js, Express, TypeScript, better-sqlite3 with WAL mode and transaction safety, bcrypt, JWT with httpOnly cookies, Zod validation, Server-Sent Events (SSE).
  - `shared/`: TypeScript domain models, Thiruvananthapuram corridor geometry, and spherical Haversine trigonometric algorithms.
- **Geofenced Notification Engine:**
  - **Road Users:** Live alerts within 300 m of remaining route ahead of vehicle; deduplicated per trip & user; auto-expires upon passage or completion.
  - **Police Stations:** Jurisdictional notifications within 3,000 m of route; deduplicated; station-scoped access control; auto-expires upon passage or completion.
  - **Hospital Triage:** Live ETA and vehicle telemetry pushed directly to receiving hospital staff via Server-Sent Events.

---

## Demo Accounts

All demo accounts share the password: **`Demo@1234`**

| Role | Email | Association / Permissions |
| :--- | :--- | :--- |
| **Emergency Driver** | `driver@demo.com` | Verified vehicle `KL-01-EM-1008 (DEMO)` &bull; Corridor activation & telemetry |
| **Road User** | `road@demo.com` | Opted-in commuter &bull; Proximity safe-yield advisories (&le; 300m) |
| **Hospital Staff** | `hospital@demo.com` | Linked to **Sample Hospital 1 (DEMO)** &bull; Triage acknowledgment & arrival reception |
| **Police Officer** | `police@demo.com` | Linked to **Sample Police Station 1 (DEMO)** &bull; Corridor dispatch acknowledgment (&le; 3km) |
| **System Admin** | `admin@demo.com` | Fleet verifications, algorithmic incident reviews, simulation lab, audit logs |

---

## Setup & Running

### 1. Install Dependencies
```bash
npm install --save-exact
```

### 2. Seed Database
Initializes SQLite database with Thiruvananthapuram hospitals, police stations, sample commuters, and demo accounts:
```bash
npm run seed
```

### 3. Build Workspaces
Compiles shared packages, backend server, and client bundle:
```bash
npm run build
```

### 4. Run Automated Test Suite
Executes Vitest suite verifying Haversine algorithms, route relevance, trip state immutability, police radius, and role enforcement:
```bash
npm test
```

### 5. Launch Development Servers
Runs backend on port `3001` and Vite client on port `5173` concurrently:
```bash
npm run dev
```

Visit the app at `http://localhost:5173`.

---

## 7-Step Interactive Demo Script

Follow this step-by-step walkthrough to experience the entire multi-stakeholder lifecycle:

### Step 1: Admin Fleet Review
1. Go to `http://localhost:5173/login` and click **Admin** (`admin@demo.com`).
2. Navigate to **Admin Control** (`/admin`).
3. Verify that the driver's vehicle `KL-01-EM-1008` is verified. Review past audit logs and incident review thresholds.

### Step 2: Driver Starts Emergency Corridor
1. Open a new window (or sign out and log in as **Driver** `driver@demo.com`).
2. Navigate to **Driver Dashboard** (`/driver`).
3. Select **Sample Hospital 1** (0.0 km from corridor finish).
4. Verify mode is set to **DEMO Simulator** (moves vehicle along route every 4 seconds).
5. Click the large red **START EMERGENCY TRIP** button and confirm in the dialog.
6. The corridor activates, broadcasting live telemetry via Server-Sent Events.

### Step 3: Road User Receives Safe-Yield Alert
1. In another browser tab/window, log in as **Road User** (`road@demo.com`).
2. Navigate to **Safe-Yield Alert** (`/road-user`).
3. Observe the immediate high-priority warning:
   - Status: *ACTIVE SAFE-YIELD ADVISORY*
   - Prominent text: *"Stay alert and give way only when safe and lawful."*
   - Real-time approaching distance (&lt; 300m) and compass direction.
   - Proximity map showing the approaching emergency vehicle.

### Step 4: Nearby Police Station Receives Corridor Dispatch Notice
1. In another browser tab/window, log in as **Police Officer** (`police@demo.com`).
2. Navigate to **Police Dashboard** (`/police`).
3. Notice that **Sample Police Station 1** (distance ~480m &le; 3,000m) has received an *Incoming Notice*.
4. Station notices prominently display: *"Demo notification. Not a replacement for emergency services."*
5. Check that stations beyond 3,000m (e.g., Station 4) were **not** notified.

### Step 5: Police Acknowledges Corridor Dispatch Notice
1. On the Police Dashboard (`/police`), click **Acknowledge Notice**.
2. Confirm the action in the confirmation modal.
3. The notice transitions to *ACKNOWLEDGED* and an audit entry is permanently logged.
4. Attempting to access another station's notices will be strictly refused (HTTP 403).

### Step 6: Destination Hospital Acknowledges Inbound Emergency
1. In another browser tab/window, log in as **Hospital Staff** (`hospital@demo.com`).
2. Navigate to **Hospital Dashboard** (`/hospital`).
3. View the incoming patient card under **Incoming**: vehicle registration, driver contact, and live ETA countdown.
4. Click **Acknowledge Emergency** and confirm in the modal. Status transitions to *ACKNOWLEDGED*.

### Step 7: Patient Arrival & Transit Completion
1. On the Driver or Hospital dashboard, click **Mark Arrived** and confirm in the modal.
2. The emergency transit transitions to terminal state *COMPLETED*.
3. Observe that all active road user alerts and police corridor notices immediately expire across all connected client tabs via Server-Sent Events.
4. Check **Trip History** on the driver dashboard and **Audit Trail** on the admin portal to review the complete event timeline.
