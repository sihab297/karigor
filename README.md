# Karigor (কারিগর)

An AI-based website that connects homeowners and tenants in Dhaka with trusted local technicians.
Customers describe a problem in Bangla, English or Banglish (or add a photo). The AI finds the right
service, urgency and a fair price range, shows safety tips in emergencies, and Smart Matching
suggests the 3 best technicians nearby.

SE331 Software Engineering Design Capstone Project.

**Live site:** <https://karigor-zeta.vercel.app> (the API runs at <https://karigor-api.onrender.com/api/v1/health>)

## Tech stack

| Part     | Tools                                               |
| -------- | --------------------------------------------------- |
| Frontend | React, Vite, TypeScript, Tailwind CSS, React Router |
| Backend  | Node.js, Express, TypeScript, Mongoose, Zod         |
| Database | MongoDB Atlas                                       |
| AI       | Anthropic Claude API (main), Google Gemini (backup) |
| Quality  | ESLint, Prettier, Vitest, Supertest                 |

## Project structure

```
karigor/
├── client/                React website
│   └── src/
│       ├── pages/         one file per page
│       ├── components/    shared UI pieces
│       └── lib/           API helper and other utilities
├── server/                Express API
│   ├── src/
│   │   ├── ai/            AI problem detector (prompt, answer format, result checks)
│   │   ├── config/        settings (.env) and database connection
│   │   ├── controllers/   handle requests and send responses
│   │   ├── data/          starting data: services, price list, safety tips, areas
│   │   ├── middleware/    error handling, login checks
│   │   ├── models/        Mongoose models
│   │   ├── routes/        API routes under /api/v1
│   │   ├── seed/          test data for npm run seed
│   │   ├── services/      business logic
│   │   ├── types/         TypeScript additions (e.g. req.user)
│   │   ├── utils/         small helpers (phone, password, tokens)
│   │   └── validators/    Zod rules for request bodies
│   ├── scripts/           seed script, AI check script and test cases
│   └── tests/             automatic tests (use an in-memory MongoDB, never real data)
└── docs/                  planning documents (start with docs/README.md)
```

## Getting started

You need **Node.js 22** or newer.

```bash
npm install                                  # install everything (run in this folder)
cp server/.env.example server/.env           # then fill in the values
cp client/.env.example client/.env
npm run seed -w server                       # fill the database with the catalog and test accounts
npm run dev                                  # starts the API (port 4000) and website (port 5173)
```

Open <http://localhost:5173>. The home page shows "API connected" when both parts are running.

## Commands

Run these from the `karigor` folder:

| Command                               | What it does                                                                       |
| ------------------------------------- | ---------------------------------------------------------------------------------- |
| `npm run dev`                         | Start the API and the website together                                             |
| `npm test`                            | Run all automatic tests                                                            |
| `npm run lint`                        | Check the code for mistakes (ESLint)                                               |
| `npm run format`                      | Format all code (Prettier)                                                         |
| `npm run typecheck`                   | Check TypeScript types                                                             |
| `npm run check`                       | Format check + lint + typecheck + tests (run before every commit)                  |
| `npm run build`                       | Build the API and the website for production                                       |
| `npm run seed -w server`              | Fill the database with the catalog, an admin and test accounts (safe to run again) |
| `npm run seed:demo -w server`         | Add demo karigors and customers around Daffodil Smart City (DIU)                   |
| `npm run seed:demo-history -w server` | Add past bookings and reviews from background customers, for the admin dashboard   |
| `npm run test:ai -w server`           | Try the AI on 22 real-looking problems (needs a Claude or Gemini key)              |

## Test accounts

After `npm run seed -w server`:

| Role        | Phone                          | Password                          |
| ----------- | ------------------------------ | --------------------------------- |
| Admin       | `ADMIN_PHONE` in `server/.env` | `ADMIN_PASSWORD` in `server/.env` |
| Customers   | 01800000001, 01800000002       | `TEST_USER_PASSWORD`              |
| Technicians | 01700000001 to 01700000019     | `TEST_USER_PASSWORD`              |

Technicians 01700000018 and 01700000019 are waiting for admin approval, and 01700000009 is on
leave (not accepting jobs).

### Demo data near DIU

`npm run seed:demo -w server` (after `npm run seed`) adds people around Daffodil Smart City:
Khagan, Akran, Kumkumari, Chandgaon, Gouripur, Ashulia, Birulia and Zirabo. It needs Cloudinary
in `server/.env` for the sample ID card picture of every karigor. Nobody gets a profile photo;
photos are added from **My account** in the app. Running it again keeps names and photos changed
in the app.

| Role      | Phone                      | Password             |
| --------- | -------------------------- | -------------------- |
| Customers | 01810000001, 01810000002   | `TEST_USER_PASSWORD` |
| Karigors  | 01710000001 to 01710000034 | `TEST_USER_PASSWORD` |

Every service has at least three approved karigors near DIU and one waiting for the admin. The ID
cards are made-up samples marked "SAMPLE", not real documents. The older test technicians who are
waiting for approval get a sample ID card too, so every card on the admin waiting list can be opened.

Some karigors have not finished applying, so the sign-up path can be shown:

- 01710000028 to 01710000032 filled in the profile but have not uploaded the NID photo, so the admin
  can't approve them yet.
- 01710000033 and 01710000034 only signed up and still have to fill in the profile.

`npm run seed:demo-history -w server` (after `seed:demo`) gives the admin dashboard something to
show: six background customers (01810000003 to 01810000008, same password) with about 30 past
bookings over the last 14 days. Most are completed with a price and a review, a few were
cancelled or not accepted. Running it again replaces that history with a fresh one ending today. It
never touches 01810000001 and 01810000002, so those stay clean for a live demo.

## Putting it online

The API runs on **Render** and the website on **Vercel**. Both build from the `dev` branch.

**API on Render** (New > Web Service, pick this repo):

| Setting           | Value                                                                        |
| ----------------- | ---------------------------------------------------------------------------- |
| Branch            | `dev`                                                                        |
| Root directory    | (leave empty)                                                                |
| Build command     | `npm ci --include=dev --ignore-scripts && npm run build -w server`           |
| Start command     | `npm run start -w server`                                                    |
| Health check path | `/api/v1/health`                                                             |
| Environment       | the values from `server/.env`, plus `NODE_ENV=production`, `NODE_VERSION=22` |

`CLIENT_URL` must be the Vercel address (CORS only allows that site). In MongoDB Atlas, Network
Access must allow `0.0.0.0/0`, because Render has no fixed IP on the free plan.

**Website on Vercel** (Add New > Project, pick this repo): `vercel.json` already sets the build. Add
one environment variable, `VITE_API_URL=https://<render-app>.onrender.com/api/v1`, then deploy.

The free Render plan sleeps after 15 minutes without visitors, so the first request after that
takes about a minute.
