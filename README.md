# CloudWise · Problem 2
Shivam Mourya · 2500320101086 · CSE 33
Compare cloud models, forecast ABES costs and simulate hourly scaling.

## System parameters
public/js/config.js defines 70% target utilization, one minimum instance and one hour scale-up delay. Each day repeats 30 times. Small/Medium/Large cost ₹4/8/16 per hour for 100/200/400 req/s. Reserved discount 40% for 720 hours. PaaS ₹6 per hour for 150 req/s, SaaS ₹150/user monthly. Each 400 req/s server costs ₹240000 over 36 months plus ₹3000 monthly. Storage ₹2/GB, transfer ₹5/GB.
The simulator starts cold, reduces immediately and bills serving hours. A target breach includes exceeding 70%, with actual overload separately reported. Common storage and transfer apply to each model. Mixed capacity is preplanned. Break-even uses upfront purchase vs ongoing on-demand cash flows.

## Technical architecture
![Architecture](docs/Architecture.png)
Vercel managed hosting and functions (PaaS) serve static assets and stateless APIs. Neon managed PostgreSQL (DBaaS/PaaS) persists scenarios across restarts. No object storage required. A shared evaluator workspace uses signed cookies. Anyone with a scenario URL can read it. Only use fictional data.

## Proof of zero cost
Neon Free and Vercel Hobby (confirmed by the account owner), with a public GitHub repository. No paid plans, upgrades or card entry were used for this deployment. Evaluation uses simulated ABES costs only.

## Scaling to 800 users
Cache static assets at the edge. Estimates run independently in serverless functions. A burst of scenario saves may hit connection or function quotas first. Use pooled database access, pagination, rate limits and retry reads with backoff. Measure latency and error rates before claiming capacity.

## Setup and API
Node 22+. Run npm install, copy .env.example to .env and run npm start. Open http://localhost:3000. Run npm test. Run neon.sql once in a new Neon database. Set DATABASE_URL privately, ROLL_NO, EVALUATOR_EMAIL, EVALUATOR_PASSWORD and a random SESSION_SECRET of at least 32 characters. Leave optional Supabase variables empty. GIT_COMMIT is a local fallback for VERCEL_GIT_COMMIT_SHA. Import repo root on Vercel Hobby, output public. Never commit .env.
POST /api/estimate accepts JSON such as
```json
{"users":120,"storageGB":50,"transferGB":100,"template":"erp","vmSize":"small","osControl":false,"campusData":true,"publicFacing":true}
```
Replace template with traffic (24 nonnegative hourly req/s). Optional name, readyMade and sharedInstitutions. Returns workload, recommendation, options with compute/storage/transfer/total, simulators, mixedPlan and breakEven. Invalid inputs return 400.
GET /health returns roll_no, problem and commit. POST /api/session with email and password signs in, GET checks state and DELETE logs out. GET /api/scenarios lists saved workloads, POST accepts the same workload as estimate. GET /api/scenarios?id=UUID reads a shared record. DELETE with id removes it. Management requires login. Share /scenario/UUID. PDF report uses Print > Save as PDF.

## Important links
- [Live application](https://cloudwise-abes-1086-skshivam6863-5650.vercel.app)
- [Health endpoint](https://cloudwise-abes-1086-skshivam6863-5650.vercel.app/health)
- [Public repository](https://github.com/shivamcse0359/cloudwise)
- Evaluator login: provided privately in the submission form.
- Demo recording: to be recorded by the student before submission.

## Declaration
ChatGPT helped generate the interface, engine, database integration, API, tests and documentation. Review and personalize the work before making any individual authorship declaration.
