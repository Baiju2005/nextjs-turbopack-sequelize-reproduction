# Next.js Turbopack – Sequelize Dependency Resolution Issue

![Next.js](https://img.shields.io/badge/Next.js-16.6.0--canary.12-black)
![Sequelize](https://img.shields.io/badge/Sequelize-6.37.8-blue)
![Status](https://img.shields.io/badge/Status-Reproduced-green)

## Overview

This repository provides a minimal reproduction of a dependency resolution issue encountered when building a Next.js application using Turbopack, Sequelize ORM, and MySQL.

Although the application exclusively uses the MySQL dialect, Turbopack attempts to resolve `pg-hstore`, a PostgreSQL-specific dependency, resulting in a production build failure.

The same application builds successfully using Webpack when the MySQL driver is explicitly provided through Sequelize's `dialectModule` option.

The purpose of this repository is to help Next.js maintainers investigate the difference in dependency resolution behavior between Turbopack and Webpack.

## Environment

| Technology | Version |
|---|---|
| Next.js | 16.6.0-canary.12 |
| Sequelize | 6.37.8 |
| MySQL2 | 3.26.6 |
| React | 19.3.1 |
| Node.js | 26.14.0 |
| npm | 11.21.3 |
| Operating System | Windows 11 Pro |
| Architecture | x64 |

## Project Structure

```text
nextjs-turbopack-sequelize-reproduction/
├── app/
│   ├── api/
│   │   └── test/
│   │       └── route.js
│   ├── layout.js
│   └── page.js
├── lib/
│   └── db.js
├── next.config.mjs
├── package.json
├── package-lock.json
└── README.md
```

## Steps to Reproduce

### 1. Clone the repository

```bash
git clone https://github.com/Baiju2005/nextjs-turbopack-sequelize-reproduction.git

cd nextjs-turbopack-sequelize-reproduction
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Verify dependencies

```bash
npm list next sequelize mysql2 pg-hstore
```

Ensure that `pg-hstore` is not installed.

### 4. Build using Turbopack

```bash
npx next build --turbopack
```

The production build fails with a dependency resolution error.

### 5. Clear the build cache

Windows PowerShell:

```powershell
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
```

Linux, macOS or Git Bash:

```bash
rm -rf .next
```

### 6. Build using Webpack

```bash
npx next build --webpack
```

The production build completes successfully with a dynamic dependency warning.

## Minimal Sequelize Configuration

File: `lib/db.js`

```javascript
import { Sequelize } from "sequelize";
import mysql2 from "mysql2";

const sequelize = new Sequelize(
  "test_db",
  "test_user",
  "test_password",
  {
    host: "localhost",
    dialect: "mysql",
    dialectModule: mysql2,
    logging: false,
  }
);

export default sequelize;
```

The application explicitly uses MySQL and provides the MySQL driver through `dialectModule`.

The database credentials are placeholders. A running MySQL database is not required to reproduce this build issue.

## API Route

File: `app/api/test/route.js`

```javascript
import sequelize from "../../../lib/db";

export const runtime = "nodejs";

export async function GET() {
  return Response.json({
    success: true,
    dialect: sequelize.getDialect(),
  });
}
```

## Next.js Configuration

File: `next.config.mjs`

```javascript
const nextConfig = {};

export default nextConfig;
```

No custom dependency externalization is enabled in the baseline reproduction.

## Actual Behavior

Turbopack fails during production compilation with the following error:

```text
Error: Turbopack build failed with 1 error:

./node_modules/sequelize/lib/dialects/postgres/hstore.js:2:16

Error: Module not found: Can't resolve 'pg-hstore'

> 2 | const hstore = require("pg-hstore")({ sanitize: true });
```

### Import Trace

```text
sequelize/lib/dialects/postgres/hstore.js
sequelize/lib/sequelize.js
sequelize/lib/index.js
sequelize/lib/index.mjs
lib/db.js
app/api/test/route.js
```

The build attempts to resolve a PostgreSQL-specific dependency despite the application being configured exclusively for MySQL.

## Expected Behavior

A MySQL-only Sequelize application should be able to complete its production build without installing an unused PostgreSQL-specific dependency, or receive actionable guidance when package externalization is required.

## Webpack Comparison

Running:

```bash
npx next build --webpack
```

Produces the following warning:

```text
Critical dependency: the request of a dependency is an expression
```

However, compilation, page data collection, static page generation, and build optimization complete successfully.

## Test Results

All tests below were performed using Next.js 16.6.0-canary.12.

| Configuration | Turbopack | Webpack |
|---|---|---|
| Default Sequelize configuration | Failed | Failed |
| Externalized database packages | Passed | Not tested |
| pg-hstore installed only | Failed during page data collection | Not tested |
| Explicit MySQL dialectModule without pg-hstore | Failed during compilation | Passed with warnings |

The explicit `dialectModule` test isolates the PostgreSQL dependency resolution issue from the dynamic MySQL driver-loading issue encountered during earlier tests.

## Working Workaround

Externalizing Sequelize and mysql2 through the Next.js configuration allowed the Turbopack production build to complete during testing.

```javascript
const nextConfig = {
  serverExternalPackages: [
    "sequelize",
    "mysql2",
  ],
};

export default nextConfig;
```

Run the production build again:

```bash
npx next build --turbopack
```

This workaround allows Node.js to load the externalized database packages instead of requiring the bundler to process their internal dependency graph.

The workaround is intentionally not enabled in the baseline reproduction configuration.

## Technical Observations

- Sequelize contains implementation code for multiple database dialects.
- Turbopack follows imports into Sequelize's PostgreSQL-specific modules.
- The missing pg-hstore dependency causes Turbopack compilation to fail.
- Webpack handles the same dependency graph differently.
- Explicitly providing mysql2 through dialectModule resolves the dynamic MySQL driver-loading error in the Webpack test.
- Externalizing the database packages provides a working Turbopack build.

These observations suggest a difference in dependency resolution and bundling behavior. The underlying root cause and whether this behavior is intentional remain subject to maintainer investigation.

## Investigation Status

- [x] Created an isolated reproduction project
- [x] Reproduced the original dependency resolution error
- [x] Tested the available Next.js canary release
- [x] Compared Turbopack and Webpack
- [x] Tested pg-hstore installation
- [x] Tested package externalization
- [x] Tested explicit MySQL dialectModule configuration
- [x] Identified a working workaround
- [ ] Maintainer review
- [ ] Upstream resolution

## Related Resources

- [Next.js](https://nextjs.org/)
- [Next.js GitHub Repository](https://github.com/vercel/next.js)
- [Turbopack Documentation](https://nextjs.org/docs/app/api-reference/turbopack)
- [Server External Packages](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages)
- [Sequelize Documentation](https://sequelize.org/)
- [MySQL2](https://github.com/sidorares/node-mysql2)

## Author

**Baiju Kumar Yadav**

Full Stack Developer

- GitHub: [@Baiju2005](https://github.com/Baiju2005)
- Linkedin : [Baiju Yadav](https://www.linkedin.com/in/baiju-yadav-4882b81aa)

## Acknowledgements

Thanks to the Next.js, Turbopack, and Sequelize maintainers for their contributions to the open-source ecosystem.

This repository is intended solely for technical investigation, reproducibility, and constructive feedback to the open-source community.