# Deploy-Tugas-Pak-Haeruddin — Backend Vintage Cafe

Express 5 + Apollo Server + Sequelize/MySQL backend. Vercel detects `src/app.js` as the Express entrypoint; it exports the Express app directly. `src/server.js` is only for local development.

## Local setup

1. Install Node.js 20+ (the project has been checked with Node.js 26) and run `npm install` in this directory.
2. Copy `.env.example` to `.env`. Fill in the Aiven host, port, password, and a new random `JWT_SECRET` locally. Never commit `.env` or send its contents in chat. If Aiven supplies a CA certificate, put its PEM contents in `DB_SSL_CA` and retain certificate verification.
3. Import the SQL dump from the workspace root with `npm run import:sql`. The script defaults to `../database-vintagecafe.sql`, refuses to run if the target database already contains tables, and adds missing `users.email`, `users.otp_code`, and `users.otp_expires_at` columns after import. Only import into a new/empty database.
4. Check the nine model/table schemas with `npm run check:schema`.
5. Start locally with `npm run dev`; health endpoint: `http://localhost:3000/health`; GraphQL endpoint: `http://localhost:3000/graphql`.

## Vercel setup

- Import this backend directory as the project root. Vercel's Express detection recognizes `src/app.js`; no custom function adapter or rewrite is needed.
- Set `NODE_ENV=production`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_DIALECT=mysql`, `DB_SSL=true`, `DB_SSL_REJECT_UNAUTHORIZED=true`, `DB_TIMEZONE=+07:00`, `JWT_SECRET`, and `CORS_ORIGIN=https://rafnex.my.id,https://www.rafnex.my.id` in Vercel Environment Variables.
- Add `api.rafnex.my.id` to the Vercel project and create the DNS record using the exact target displayed by Vercel. The app allows browser origins only from `https://rafnex.my.id` and `https://www.rafnex.my.id` in production.
- OTP email delivery is optional; configure `RESEND_API_KEY` and a verified `RESEND_FROM` sender before enabling it.

## Security notes

- Generate fresh `JWT_SECRET`, database credentials, and admin credentials; do not reuse any values present in old notes or dumps.
- The SQL import contains existing user records and drops/recreates its nine tables, so use a new database or make a verified backup first.
- `npm audit --omit=dev` reported no runtime vulnerabilities after applying the lockfile overrides. Development dependencies may still report advisories; review `npm audit` before upgrading them.
