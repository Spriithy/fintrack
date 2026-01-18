# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal investment tracking application for a French individual investor. Consolidates multiple broker portfolios, tracks transactions, and visualizes investment performance.

-   **Backend:** FastAPI (Python 3.12+)
-   **Frontend:** React 18 + TypeScript + Vite
-   **Database:** SQLite with WAL mode
-   **UI:** Tailwind CSS + React Aria Components

## Development Commands

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload          # Dev server on :8000

# Database migrations
alembic revision --autogenerate -m "description"
alembic upgrade head

# Testing
pytest
pytest tests/test_file.py::test_name   # Single test
```

### Frontend

```bash
cd frontend
npm install
npm run dev      # Dev server on :5173
npm run build    # Production build
npm run lint     # ESLint
```

## Architecture

### Backend (`backend/`)

```
app/
├── main.py           # FastAPI app, CORS, router includes
├── config.py         # Pydantic settings from .env
├── database.py       # SQLAlchemy engine, session, Base
├── dependencies.py   # Auth dependency (get_current_user)
├── models/           # SQLAlchemy ORM models
├── schemas/          # Pydantic request/response schemas
├── routers/          # API endpoints by domain
├── services/         # Business logic (to be added)
└── utils/            # Security (JWT, password hashing), parsers
```

**Patterns:**

-   Routers define endpoints, call services for business logic
-   `CurrentUser` and `DbSession` are typed dependency annotations
-   All API routes prefixed with `/api`

### Frontend (`frontend/src/`)

```
├── main.tsx          # Entry point with QueryClientProvider
├── App.tsx           # Root component
├── lib/              # api.ts (Axios), query-client.ts, utils.ts
├── hooks/            # TanStack Query hooks (usePortfolios, etc.)
├── types/            # TypeScript interfaces
└── components/       # UI components (ui/, layout/, charts/, etc.)
```

**Patterns:**

-   All API calls go through `lib/api.ts` (handles auth token injection)
-   Server state managed via TanStack Query hooks in `hooks/`
-   Path alias `@/` maps to `src/`

### Data Models

**User** → **Portfolio** (1:N) → **Transaction** (1:N)

Transaction types: `BUY`, `SELL`, `DIVIDEND`, `DEPOSIT`, `WITHDRAWAL`, `FEE`

## API Endpoints

-   `POST /api/auth/login` - Get JWT token (form data: username, password)
-   `POST /api/auth/register` - Create user
-   `GET /api/auth/me` - Current user info
-   `GET|POST /api/portfolios` - List/create portfolios
-   `GET|PUT|DELETE /api/portfolios/{id}` - Single portfolio CRUD
-   `GET|POST /api/transactions` - List (with filters)/create transactions
-   `POST /api/transactions/bulk` - Bulk create
-   `GET /api/health` - Health check

## Key Libraries

**Backend:** fastapi, sqlalchemy, alembic, pydantic-settings, python-jose, passlib, pandas

**Frontend:** @tanstack/react-query, @tanstack/react-router, @tanstack/react-table, react-aria-components, react-hook-form, zod, axios, recharts, date-fns, lucide-react

## React coding rules

-   Always store your plans and todos in the current folder's .claude/ subdirectory instead of ~/.claude
-   Place the components in the file tree where they fit best. Create new directories when you see fit, but keeping them sufficiently general so as not to multiply the number of folders
-   Always use ReactAria components where possible, respecting their best practice patterns (browse docs when you have a doubt or to have the latest info)
-   Focus on leveraging Tanstack frameworks when applicable
-   Don't create inline function components unless strictly necessary
-   Always keep in mind react compiler is enabled
-   When using an opensource library, don't hesitate to browse its docs to check usage and patterns
-   Try to limit your usage of useEffect to the strict minimum. Effects cause re-renders which negatively impact performance and user experience
-   Try to reuse components you've already developped as much as possible. This might require you tweaking them and updating their other usages locations
