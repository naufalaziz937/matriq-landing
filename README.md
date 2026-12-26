# MATRIQ · Nuxt

Production is https://matriqedu.vercel.app from main on matriq-landing.
Promote dev-rust → staging-rust → main after npm run verify, npm run build,
isolated role tests and an authenticated preview check. The Rust frontend uses
same-origin /api and a fixed upstream at https://matriq-rust-api.onrender.com.
The Render repository matriq-rust-api uses the same Rust promotion order.
Deploy the tested API first. Keep CORS origins exact for refresh and logout.
The dev-rust preview keeps matriq-rust.vercel.app. Existing production aliases
remain assigned to the project and follow main. Preview shares the live API.
Use disposable local fixtures for writes.

The Express maintenance path is dev-express → staging-express only.
Keep the separate Express backend running. Never merge this path to main.
Backup tag express-before-rust-20261226 points to e99410c.
For emergency rollback restore Vercel deployment dpl_3G2J7uJ5CyL1LGHkkogp8yz6ZYXj
with its original Express environment. Restore the last healthy Render deploy
if necessary. Verify login and routing before resuming automatic releases.
Do not reset the database or rewrite Git history.

## Nuxt

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
