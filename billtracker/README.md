# Bill Tracker

A fresh, standalone project (separate from the `kin-personal` Next.js app in
this repo) with one job: know how much money you have left this week after
bills and spending.

- **`backend/`** — small Node/Express + Prisma (SQLite) API. Talks to Plaid
  to sync your bank transactions, stores the bills you tell it about, and
  computes "how much is left this week."
- **`ios/`** — native SwiftUI app (iOS 16+) that talks to the backend.

This was written in an environment without Xcode or a Swift toolchain, so the
backend has been run and exercised end-to-end, but the iOS app has **not**
been compiled — you'll need to create the Xcode project and build it on your
Mac. See "iOS setup" below for exact steps.

## What it does

- **This Week tab**: shows your weekly budget, what you've spent so far
  (from synced bank transactions), any bills due this week, and what's left.
- **Bills tab**: add recurring bills (name, amount, day of month due,
  autopay flag), mark them paid/unpaid each month, delete them.
- **Bank tab**: connect a bank account via Plaid Link so transactions sync
  automatically.

The "leftover" math (see `backend/src/weekly.js`):

```
leftoverThisWeek = weeklyBudget - spentThisWeek - unpaidBillsDueThisWeek
```

## Backend setup

Requires Node 18+.

```bash
cd billtracker/backend
npm install
cp .env.example .env
```

Edit `.env`:
- `PLAID_CLIENT_ID` / `PLAID_SECRET` — get these free from
  https://dashboard.plaid.com/team/keys (start with `PLAID_ENV=sandbox`,
  which uses fake test banks — no real bank credentials needed to try it).
- `APP_API_KEY` — make up any string; the iOS app must send this same value
  on every request (there's no multi-user login in v1, just a shared key).

Then:

```bash
npx prisma migrate dev --name init   # creates dev.db and the schema
npm run dev                          # starts on http://localhost:4000
```

Quick smoke test:

```bash
curl localhost:4000/health
curl -H "x-api-key: <your APP_API_KEY>" localhost:4000/summary
```

### Plaid sandbox test credentials

When Plaid Link opens in sandbox mode, search for any institution (e.g.
"Chase") and log in with username `user_good` / password `pass_good` to get
fake linked accounts and transactions to test with.

### Deploying the backend

For the iOS app to reach it from your phone (not just the simulator), the
backend needs a real URL. Easiest options: deploy to Railway/Render/Fly.io
(all have free tiers that work fine for a single-user app), or run it on
your Mac and point the app at your Mac's LAN IP while testing locally.

## iOS setup

The `ios/BillTracker/` folder has all the Swift source, organized as:

```
ios/BillTracker/
  BillTrackerApp.swift       # app entry point, tab bar
  Models/Models.swift        # Codable types matching the backend's JSON
  Networking/Config.swift    # backend URL + API key — EDIT THIS
  Networking/APIClient.swift # REST client
  ViewModels/                # ObservableObject view models
  Views/                     # SwiftUI screens
```

To turn this into a buildable Xcode project:

1. Open Xcode → **File → New → Project → iOS → App**. Name it `BillTracker`,
   interface: SwiftUI, language: Swift. Save it as `ios/` (or anywhere you
   like — the folder above is just organized source, not an `.xcodeproj`).
2. Delete the default `ContentView.swift` Xcode generates.
3. Drag the `Models/`, `Networking/`, `ViewModels/`, `Views/` folders (and
   `BillTrackerApp.swift`) from this repo into your Xcode project navigator
   — check "Copy items if needed" and add them to the `BillTracker` target.
4. Edit `Networking/Config.swift`: set `backendBaseURL` to wherever your
   backend is running, and `apiKey` to match `APP_API_KEY` in the backend's
   `.env`.
5. Add Plaid's Link SDK: **File → Add Package Dependencies** →
   `https://github.com/plaid/plaid-link-ios`. Then in
   `Views/ConnectBankView.swift`, uncomment the `import LinkKit` line and
   the LinkKit code inside `connect()` (it's commented out because this
   environment couldn't verify it compiles against the SDK — check
   [Plaid's iOS Link docs](https://plaid.com/docs/link/ios/) if the exact
   API has moved since this was written).
6. If testing on a physical device with a local backend, use your Mac's LAN
   IP in `Config.swift` (not `localhost`) and make sure your phone is on the
   same network. `http://` (not `https://`) requires an
   App Transport Security exception for local dev — add
   `NSAppTransportSecurity` → `NSAllowsArbitraryLoads` (dev only; use a real
   HTTPS backend for anything beyond local testing).
7. Build and run (⌘R).

## What's deliberately simple (v1)

- **Single user, shared API key** — no login screen, no multi-user
  accounts. Fine for personal use; would need real auth to share with
  others or ship publicly.
- **One weekly budget number** — not per-category budgets.
- **Bills track a day-of-month**, not full recurrence rules (no biweekly,
  no "last Friday of the month").
- **No push notifications yet** for upcoming bills — would be a natural
  next step (APNs + a scheduled job on the backend).
