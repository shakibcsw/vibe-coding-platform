# <img src="public/logo.svg" width="32" height="32" /> Vibe Coding Platform

Vibe is a state-of-the-art, AI-powered coding platform that enables developers to design, prototype, and build web applications directly in the browser. Powered by Google Gemini and utilizing WebContainer technology, Vibe provides a full dev-environment experience in-browser.

---

## Architecture Overview

Below is the conceptual architecture showing how the user's browser, the Next.js server, Google Gemini, and database/storage components interact:

```mermaid
graph TD
    User([User Browser]) -->|Prompts & Edits| LeftSide[Chat Interface / Monaco Editor]
    User -->|Previews app| RightSide[WebContainer / Web Preview]
    LeftSide -->|API requests /api/chat| NextServer[Next.js Server]
    NextServer -->|Deducts Credits & Fetches History| DB[(PostgreSQL Database)]
    NextServer -->|Streams Text & Executes Tools| Gemini[Gemini 3.1 Flash Lite API]
    Gemini -->|Returns File Operations| NextServer
    NextServer -->|Pipes Event Stream| LeftSide
    LeftSide -->|Applies updates| RightSide
    RightSide -->|Renders & serves app| User
    LeftSide -->|Uploads Attachments| S3[S3 / R2 Storage]
```

---

## Key Features

- **AI Code Assistant**: Seamlessly prompt AI to write, refactor, and update code within the project.
- **In-Browser Execution**: Uses WebContainer technology to boot, install dependencies, and run hot-reloading dev servers directly in the client.
- **Modern Social Authentication**: Secured using `better-auth` supporting Google and GitHub OAuth providers.
- **S3 Integration**: Integrates Presigned S3 file uploads for managing project resources and assets.
- **Responsive Visual Studio**: Dual-pane workspace offering visual preview, code editor, terminal, and AI prompt console side-by-side.
- **Quick Theme Toggle**: Instantly switch between light and dark modes by pressing the `D` key (when not focused on input elements).

---

## Tech Stack

- **Core**: Next.js 16 (Turbopack), React 19
- **Database**: PostgreSQL with Prisma ORM
- **Styling**: Tailwind CSS v4, Vanilla CSS
- **Auth**: better-auth (Google & GitHub OAuth)
- **LLM**: Google Gemini API via `@google/genai`
- **Storage**: Amazon S3 (using `@aws-sdk/client-s3`)
- **State & Utils**: Zustand, xterm.js, jszip

---

## Getting Started

Follow the steps below to clone, install, and set up Vibe on your local environment.

### Prerequisites

- **Node.js**: `v22.13` or higher (required by `pnpm` v11+)
- **Package Manager**: `pnpm` (v11+ is recommended, standard v10 or v9 also works. Vibe utilizes `pnpm` exclusively).
- **Database**: PostgreSQL instance

### Installation & Setup

1. **Clone the repository**:
   Clone the workspace repository using standard Git command:

   ```bash
   git clone https://github.com/shakibcsw/vibe-coding-platform.git
   cd vibe-coding-platform
   ```

2. **Install dependencies**:
   Run standard dependency installation via `pnpm`:

   ```bash
   pnpm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file based on the provided template:

   ```bash
   cp .env.example .env
   ```

   Open the `.env` file and fill in all the required keys:
   - **Database**: `DATABASE_URL` (PostgreSQL connection string)
   - **Auth**: `BETTER_AUTH_SECRET` (generate with `openssl rand -hex 32`) and your OAuth provider secrets (GitHub, Google).
   - **AI Services**: `GEMINI_API_KEY` (Gemini API access key)
   - **Storage**: Amazon S3 / Cloudflare R2 bucket credentials (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT`, `AWS_S3_BUCKET_NAME`).
   - **Email**: `RESEND_API_KEY` for email verifications.

4. **Initialize S3 Storage Buckets**:
   Create and configure the required cloud buckets:

   ```bash
   pnpm run bucket:setup
   ```

5. **Run Database Migrations**:
   Run database schema migrations and generate the Prisma Client code:

   ```bash
   pnpm run db:migrate
   ```

6. **Start the Development Server**:
   Start the local development server:
   ```bash
   pnpm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) to access the Vibe Coding Platform.

---

## Available Scripts

### General

- `pnpm run dev`: Starts the Next.js dev server with Turbopack.
- `pnpm run build`: Builds the production-ready package.
- `pnpm run start`: Runs the built Next.js production server.

### Code Quality & Formatting

- `pnpm run lint`: Runs ESLint checks.
- `pnpm run format`: Formats code files using Prettier.
- `pnpm run format:check`: Validates file formatting using Prettier.
- `pnpm run typecheck`: Compiles and checks types across the core codebase.

### Database (Prisma)

- `pnpm run db:generate`: Generates the Prisma client.
- `pnpm run db:migrate`: Performs migrations and updates the client.
- `pnpm run db:studio`: Opens Prisma Studio database GUI interface.
- `pnpm run db:reset`: Resets the database state.

### S3 Buckets

- `pnpm run bucket:setup`: Connects to S3 and initializes storage buckets.
- `pnpm run bucket:teardown`: Deletes all active storage buckets.
