# Udyam Registration Portal Clone

**Developed by:** Yashraj Singh  
A **production-grade, full-stack** replica of the [Udyam MSME Registration Portal](https://udyamregistration.gov.in/UdyamRegistration.aspx), covering **Step 1 (Aadhaar + OTP)** and **Step 2 (PAN Verification)**.

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) + TypeScript |
| Styling | Vanilla CSS (custom design system) |
| Backend | Node.js + Express.js |
| ORM | Prisma v5 |
| Database | Supabase (PostgreSQL) – free tier |
| Testing | Jest + Supertest |
| PIN Code | api.postalpincode.in (free) |
| Docker | Docker + Docker Compose |

---

## 📁 Project Structure

```
openbiz/
├── scraper/                  # Web scraping module
│   ├── scraper.js            # Cheerio/Axios scraper
│   ├── form-schema.json      # Extracted form schema
│   └── package.json
├── backend/                  # Express REST API
│   ├── src/
│   │   ├── index.js          # Express server
│   │   ├── routes/
│   │   │   └── submission.js # All API routes
│   │   ├── middleware/
│   │   │   └── validation.js # Validation rules
│   │   └── lib/
│   │       ├── prisma.js     # Prisma client
│   │       └── supabase.js   # Supabase client
│   ├── prisma/
│   │   └── schema.prisma     # Database schema
│   ├── tests/
│   │   ├── validation.test.js
│   │   └── api.test.js
│   ├── .env.example
│   └── Dockerfile
├── frontend/                 # Next.js 14 app
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx      # Step 1: Aadhaar form
│   │   │   ├── step2/        # Step 2: PAN form
│   │   │   ├── success/      # Success page
│   │   │   └── layout.tsx
│   │   ├── components/
│   │   │   ├── SiteHeader.tsx
│   │   │   ├── SiteFooter.tsx
│   │   │   ├── StepTracker.tsx
│   │   │   └── OTPModal.tsx
│   │   └── styles/
│   │       └── globals.css   # Full design system
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## 🛠️ Quick Start

### Prerequisites
- Node.js 18+
- npm 9+

### 1. Clone & Setup

```bash
cd openbiz
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your Supabase credentials
npm install
npx prisma@5.22.0 generate
npm run dev
```

The API will run on **http://localhost:5000**

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The app will run on **http://localhost:3000**

### 4. Scraper (optional)

```bash
cd scraper
npm install
npm run scrape
```

---

## 🗄️ Supabase Database Setup

1. Go to [supabase.com](https://supabase.com) → Create a free project
2. In **Settings → API**, copy your:
   - **Project URL** → `SUPABASE_URL`
   - **anon public** key → `SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY`
3. In **Settings → Database → Connection string**, copy the URI → `DATABASE_URL`
4. Paste into `backend/.env`
5. Run: `cd backend && npx prisma@5.22.0 db push`

This will create:
- `udyam_submissions` table
- `otp_sessions` table

> **Demo Mode**: Without Supabase configured, the app runs with an in-memory store. Everything works except data doesn't persist between restarts.

---

## 🧪 Testing

```bash
cd backend
npm test
# or with coverage:
npm run test:coverage
```

**Test coverage includes:**
- ✅ Aadhaar validation (valid/invalid/edge cases)
- ✅ PAN validation (all formats)
- ✅ OTP validation
- ✅ Name validation
- ✅ Organisation type validation
- ✅ `POST /api/validate-aadhaar` – success, invalid inputs
- ✅ `POST /api/verify-otp` – correct/incorrect OTP
- ✅ `POST /api/validate-pan` – valid/invalid PAN
- ✅ `POST /api/submit` – full flow
- ✅ 404 handling

---

## 🐳 Docker

```bash
# Copy and fill in credentials
cp backend/.env.example .env

# Build and run everything
docker-compose up --build
```

- Frontend: http://localhost:3000
- Backend: http://localhost:5000

---

## 🔌 API Reference

### `POST /api/validate-aadhaar`
Validates Aadhaar + name, creates session, simulates OTP send.

**Request:**
```json
{ "aadhaar_number": "234567890123", "entrepreneur_name": "Rajesh Kumar" }
```
**Response:**
```json
{ "success": true, "session_token": "...", "otp_hint": "123456" }
```

### `POST /api/verify-otp`
Verifies the OTP for a session.
```json
{ "session_token": "...", "otp": "123456" }
```

### `POST /api/validate-pan`
Validates PAN number for an Aadhaar-verified session.
```json
{ "session_token": "...", "organization_type": "Proprietorship", "pan_number": "ABCDE1234F" }
```

### `POST /api/submit`
Stores the complete submission.
```json
{
  "aadhaar_number": "234567890123",
  "entrepreneur_name": "Rajesh Kumar",
  "organization_type": "Proprietorship",
  "pan_number": "ABCDE1234F"
}
```

### `GET /api/health`
Health check endpoint.

---

## ✅ Validation Rules

| Field | Rule |
|-------|------|
| Aadhaar | `/^\d{12}$/` · Cannot start with 0 or 1 |
| Name | `/^[A-Za-z .]{2,100}$/` |
| OTP | `/^\d{6}$/` |
| PAN | `/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/` |
| Organisation | Must be one of 9 valid types |

---

## 🏆 Features

- ✅ **Web Scraping** – Cheerio/Axios scraper + documented form-schema.json
- ✅ **Step 1** – Aadhaar + name validation + OTP modal
- ✅ **Step 2** – Organisation type + PAN with live visualizer
- ✅ **Real-time validation** – Per-field, on blur and submit
- ✅ **OTP Modal** – 6-box input, countdown timer, auto-submit on paste
- ✅ **Progress Tracker** – Visual step indicator
- ✅ **Backend API** – Express + Prisma + Supabase
- ✅ **In-memory fallback** – Works without DB configured
- ✅ **Unit Tests** – 30+ test cases
- ✅ **Docker** – Full containerization
- ✅ **Accessibility** – ARIA labels, keyboard navigation
- ✅ **Responsive** – Mobile-first design

---

## 📄 License

For educational and demonstration purposes only. Not affiliated with the Government of India.
