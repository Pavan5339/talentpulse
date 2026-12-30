# TalentPulse: demo build

This branch is a **demo build** of TalentPulse, prepared so the app can be shown live without
provisioning every third-party service the original needs. The application code is the same; the
differences are listed below, honestly, so nothing looks like more than it is.

Live: https://talentpulse-pied.vercel.app (the login page has a **Explore the live demo** button that
signs into a seeded recruiter account with sample data).

## What works end to end

- **Recruiter dashboard** over real rows in Postgres: jobs, candidates, completion rate, average resume
  fit, verdict distribution, activity timeline.
- **Job creation with resume screening**: upload a PDF, text is extracted server-side, the LLM scores it
  against the job description, writes a two-sentence summary and drafts five tailored questions.
- **Candidate interview**: the public link (`/interview/<shareable_link>`) opens a real LLM interview.
  The interviewer asks one focused question at a time, adapts to the answer, and stops when it has
  enough signal.
- **Scored evaluation**: when the interview ends, the transcript is graded (technical score,
  communication score, strengths, weaknesses, summary, verdict) and persisted with the transcript.

Verified on 29-30 Dec 2026 by taking a candidate through a full interview and reading the row back out
of Postgres: status `COMPLETED`, technical 7/10, communication 6/10, verdict and a nine-message
transcript.

## Differences from the original app

1. **The interview is typed, not spoken.** The original room uses Vapi for real-time voice. No Vapi key
   is provisioned here, so `app/interview/[link]/start/page.tsx` selects `text-room.tsx` when
   `NEXT_PUBLIC_VAPI_PUBLIC_KEY` is unset. Same LLM pipeline, same evaluation, no microphone.
   Set the key and the original voice room takes over with no other change.
2. **One-click demo login.** `demoLoginAction()` in `app/actions/auth.ts` signs in with
   `DEMO_EMAIL` / `DEMO_PASSWORD` from server-side environment variables. They never reach the client
   bundle. The seeded account owns the sample data.
3. **Model.** The original code targets `llama-3.3-70b-versatile`; the free Groq tier used here serves
   `openai/gpt-oss-120b`, so `app/actions/ai.ts` uses that.
4. **Verdict chart fix.** `getDashboardDataAction()` returned a hardcoded `verdictStats: []`, so the
   AI verdict distribution chart could never render. It is now computed from completed evaluations.

## Security posture, stated plainly

Row-level security here is **demo-grade**: the public candidate flow has to read a job by its
shareable link and write an interview without a signed-in user, so `anon` can select jobs and insert
and update interviews. For a real deployment that is not acceptable. The production shape is:

- a signed, single-use token per candidate interview instead of open anon access,
- all writes through server actions using the service role, never from the client,
- a private storage bucket with signed URLs for resumes and recordings.

Say this before someone else points it out; it is the honest version.

## Running it

```bash
npm install
npm run dev     # needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
                # GROQ_API_KEY, DEMO_EMAIL, DEMO_PASSWORD
```

Schema: `public.jobs` and `public.interviews`, plus a public `resumes` storage bucket. Columns are
whatever the server actions in `app/actions/*.ts` read and write; they are the source of truth.
