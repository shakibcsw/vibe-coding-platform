# Contributing to Vibe

We're excited that you are interested in contributing to Vibe! This document contains guidelines and instructions to help you fork, clone, set up, sync, branch, and submit a pull request for your contributions.

---

## 1. Forking the Repository

Before making changes, you should fork the main Vibe repository to your own GitHub account:

1. Go to the [Vibe Repository on GitHub](https://github.com/shakibcsw/vibe-coding-platform).
2. Click the **Fork** button in the top-right corner.
3. Choose your personal GitHub account as the destination.

---

## 2. Cloning the Repository

After forking, clone your personal fork repository to your local machine:

```bash
# Replace <your-username> with your actual GitHub account name
git clone https://github.com/<your-username>/vibe-coding-platform.git
cd vibe-coding-platform
```

---

## 3. Local Environment Setup

We use `pnpm` as the package manager for Vibe. Do **not** use `npm`, `yarn`, or `bun`.

1. **Install Dependencies**:

   ```bash
   pnpm install
   ```

2. **Configure Environment Variables**:

   ```bash
   cp .env.example .env
   ```

   Edit the `.env` file with your local configurations (PostgreSQL Database URL, GitHub/Google OAuth keys, Gemini API key, S3 Storage credentials, Resend email keys).

3. **Prisma Client & Database Migrations**:
   Run the db setup script to generate the client and apply PostgreSQL schema changes:

   ```bash
   pnpm run db:migrate
   ```

4. **S3 Bucket Initialization**:
   Ensure S3/R2 storage buckets are provisioned and set up:

   ```bash
   pnpm run bucket:setup
   ```

5. **Start Dev Server**:
   Ensure the local environment is working:
   ```bash
   pnpm run dev
   ```

---

## 4. Managing the Upstream Stream (Syncing)

To keep your personal fork up-to-date with the main repository (referred to as the `upstream` remote stream), add the main repo as a remote and fetch updates periodically:

1. **Add the Upstream Remote**:

   ```bash
   git remote add upstream https://github.com/shakibcsw/vibe-coding-platform.git
   ```

2. **Sync Updates**:
   Always sync your local `main` branch with the upstream stream before starting work on a new feature or bugfix:

   ```bash
   # Fetch all upstream modifications
   git fetch upstream

   # Switch to your local main branch
   git checkout main

   # Merge the upstream stream changes into your local main
   git merge upstream/main

   # Push updated main to your fork on GitHub
   git push origin main
   ```

---

## 5. Branching Strategy

Create a new branch for each contribution. Never make changes directly on your `main` branch.

1. **Create a branch** off the synchronized local `main` branch:
   ```bash
   # Use descriptive branch prefixes (e.g., feature/, bugfix/, docs/)
   git checkout -b feature/your-feature-name
   ```
2. Make your code changes inside this branch.

---

## 6. Coding Standards & Pre-Commit Verification

Before committing and pushing your changes, you must verify that your code conforms to the project's quality checks. Run the following checks locally:

- **Formatting Check**:
  We use Prettier to verify file formatting.
  - To check formatting:
    ```bash
    pnpm run format:check
    ```
  - To automatically format files:
    ```bash
    pnpm run format
    ```

- **Static Linting**:
  Verify code quality and clean syntax using ESLint:

  ```bash
  pnpm run lint
  ```

- **TypeScript Type Safety**:
  Verify compile-time types across Next.js and React pages:

  ```bash
  pnpm run typecheck
  ```

- **Build Validation**:
  Test next build to ensure production compilation completes without error:
  ```bash
  pnpm run build
  ```

---

## 7. Submitting a Pull Request (PR)

Once you've made your changes and verified they pass all validation checks:

1. **Commit your changes**:
   Write clean, descriptive commit messages:
   ```bash
   git commit -am "feat: added new awesome feature or resolved issue"
   ```
2. **Push to your fork**:
   ```bash
   git push origin feature/your-feature-name
   ```
3. **Open the Pull Request**:
   - Navigate to the [Vibe Repository on GitHub](https://github.com/shakibcsw/vibe-coding-platform).
   - You will see a prompt to compare and open a pull request for your recently pushed branch.
   - Click **Create pull request**.
   - Fill out the Pull Request template completely, linking any issues this change resolves.
4. **CI Verification**:
   - Once submitted, our GitHub Actions CI pipeline automatically runs `pnpm run format:check`, `pnpm run lint`, `pnpm run typecheck`, and `pnpm run build` to verify your branch. Ensure all checks pass.
