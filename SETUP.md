# AbstractAI — Setup Guide

## Prerequisites
- Node.js 18+
- Supabase account (free tier works)
- Anthropic API key

## 1. Environment Variables

Copy `.env.local` and fill in your values:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
ANTHROPIC_API_KEY=sk-ant-...
```

Get these from:
- **Supabase**: Project Settings → API
- **Anthropic**: console.anthropic.com → API Keys

## 2. Supabase Setup

### Database
Run the SQL in `supabase-schema.sql` in your Supabase SQL Editor:
- Go to SQL Editor in Supabase Dashboard
- Paste and run the contents of `supabase-schema.sql`

### Storage Bucket
Create a storage bucket called `leases`:
1. Go to Storage in Supabase Dashboard
2. Click "New bucket"
3. Name: `leases`
4. Uncheck "Public bucket" (private)
5. Save

### Google OAuth (optional)
To enable "Continue with Google":
1. Go to Authentication → Providers → Google
2. Enable Google and add your OAuth credentials
3. Add `http://localhost:3000/auth/callback` to redirect URLs
4. For production, add your domain's callback URL too

## 3. Install & Run

```bash
npm install
npm run dev
```

Open http://localhost:3000

## 4. Deploy to Vercel

```bash
npx vercel
```

Add all `.env.local` variables as Vercel environment variables.

Update Supabase Auth redirect URLs to include your production domain:
- `https://your-app.vercel.app/auth/callback`

## Architecture

```
/src
├── app/
│   ├── page.tsx              # Marketing homepage
│   ├── login/page.tsx        # Auth (email + Google)
│   ├── dashboard/page.tsx    # Abstraction history
│   ├── upload/page.tsx       # PDF upload
│   ├── abstract/[id]/
│   │   ├── page.tsx          # Abstract view
│   │   └── report/page.tsx   # Printable PDF report
│   ├── auth/callback/route.ts # OAuth callback
│   └── api/
│       ├── upload/route.ts   # PDF → Supabase Storage
│       ├── extract/route.ts  # PDF text → Claude → JSON
│       └── abstractions/     # CRUD API
├── components/
│   ├── layout/               # Navbar, Footer
│   └── ui/                   # AbstractField, SectionCard, LeaseAbstractView
├── lib/
│   ├── supabase/             # Client, server, middleware helpers
│   └── utils.ts              # Formatting, chunking utilities
└── types/index.ts            # LeaseAbstract, Abstraction types
```

## Extracted Fields

Claude extracts 30+ fields organized into sections:
- Parties (landlord, tenant, guarantor)
- Premises (address, suite, RSF, lease type)
- Term (dates, months)
- Base Rent (full schedule, escalations)
- Operating Expenses (structure, base year, CAP)
- TI Allowance
- Options (renewal, expansion, termination)
- Assignment & Subletting
- ROFO/ROFR
- Key Dates
- Special Provisions (free rent, parking, signage, exclusivity)

Fields with low confidence are automatically flagged with ⚠ for manual review.
