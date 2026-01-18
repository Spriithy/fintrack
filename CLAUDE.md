# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal investment tracking application for a French individual investor. Consolidates multiple broker portfolios, tracks transactions, and visualizes investment performance.

- **Backend:** FastAPI (Python 3.12+)
- **Frontend:** React 18 + TypeScript + Vite
- **Database:** SQLite with WAL mode
- **UI:** Tailwind CSS + React Aria Components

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
├── services/         # Business logic (import services, calculators)
└── utils/            # Security (JWT, password hashing), parsers
```

**Patterns:**

- Routers define endpoints, call services for business logic
- `CurrentUser` and `DbSession` are typed dependency annotations (never use `= None` defaults)
- All API routes prefixed with `/api`
- Error messages in French (UI language is French)
- HTTP 400 for validation/parse errors, 404 only for missing resources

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

- All API calls go through `lib/api.ts` (handles auth token injection)
- Server state managed via TanStack Query hooks in `hooks/`
- Path alias `@/` maps to `src/`

### Data Models

**User** → **Portfolio** (1:N) → **Transaction** (1:N) → **Asset** (N:1)

**User** → **BrokerConnection** (1:N) → **PortfolioBrokerLink** (1:N) → **Portfolio**

Transaction types: `BUY`, `SELL`, `DIVIDEND`, `DEPOSIT`, `WITHDRAWAL`, `FEE`, `TAX`, `INTEREST`, `TRANSFER`

Supported brokers: Interactive Brokers (IBKR), Saxo Bank

## API Endpoints

- `POST /api/auth/login` - Get JWT token (form data: username, password)
- `POST /api/auth/register` - Create user
- `GET /api/auth/me` - Current user info
- `GET|POST /api/portfolios` - List/create portfolios
- `GET|PUT|DELETE /api/portfolios/{id}` - Single portfolio CRUD
- `GET /api/portfolios/{id}/summary` - Portfolio positions and metrics
- `GET /api/portfolios/{id}/dividends/monthly` - Dividend breakdown
- `GET /api/portfolios/{id}/costs` - Fees and taxes breakdown
- `POST /api/portfolios/{id}/import/ibkr` - Import IBKR CSV
- `POST /api/portfolios/{id}/import/saxo` - Import Saxo XLSX
- `GET|POST /api/transactions` - List (with filters)/create transactions
- `POST /api/transactions/bulk` - Bulk create
- `GET|POST /api/assets` - List/create assets
- `GET|PUT|DELETE /api/assets/{id}` - Single asset CRUD
- `GET|POST|DELETE /api/broker-connections` - Broker connection management
- `GET /api/health` - Health check

## Key Libraries

**Backend:** fastapi, sqlalchemy, alembic, pydantic-settings, python-jose, passlib, pandas, openpyxl, httpx

**Frontend:** @tanstack/react-query, @tanstack/react-router, @tanstack/react-table, react-aria-components, react-hook-form, zod, axios, recharts, date-fns, lucide-react

## React coding rules

- Always store your plans and todos in the current folder's .claude/ subdirectory instead of ~/.claude
- Place the components in the file tree where they fit best. Create new directories when you see fit, but keeping them sufficiently general so as not to multiply the number of folders
- **File constraints (enforced by ESLint):**
    - Maximum 300 lines per file (excluding blank lines and comments)
    - One React component per file (no multiple component definitions)
- **Always use ReactAria components where possible**, respecting their best practice patterns (browse docs when you have a doubt or to have the latest info)
- **Focus on leveraging Tanstack frameworks** when applicable
- Don't create inline function components unless strictly necessary
- Always keep in mind react compiler is enabled
- When using an opensource library, don't hesitate to browse its docs to check usage and patterns
- Try to limit your usage of useEffect to the strict minimum. Effects cause re-renders which negatively impact performance and user experience
- Try to reuse components you've already developped as much as possible. This might require you tweaking them and updating their other usages locations

## React Aria Guidelines

**Documentation:** https://react-aria.adobe.com (append `.md` to paths for LLM-friendly content)

### Component Selection Hierarchy

1. **Use React Aria Components first** (`react-aria-components` package) - pre-built accessible patterns
2. **Use React Aria hooks** (`react-aria` package) - when base components aren't sufficient
3. **Build custom only when necessary** - rare cases where hooks don't cover the use case

### Styling Patterns

**Use Tailwind data attribute modifiers for state styling:**
```tsx
// Preferred: use data-* attribute selectors
<Button className="bg-primary hover:bg-primary/90 data-[pressed]:bg-primary/80 data-[disabled]:opacity-50">

<ListBoxItem className="px-3 py-2 rounded cursor-pointer hover:bg-secondary data-[selected]:bg-primary data-[focused]:ring-2">
```

**Available data attributes:**
- `data-selected`, `data-focused`, `data-hovered`, `data-pressed`
- `data-disabled`, `data-readonly`, `data-invalid`
- `data-entering`, `data-exiting` (for animations)
- `data-open`, `data-placement` (for popovers/overlays)

### Component Composition Patterns

**Modals/Dialogs structure:**
```tsx
<ModalOverlay className="fixed inset-0 z-50 bg-black/50">
  <Modal className="...">
    <Dialog className="outline-none">
      <Heading slot="title">...</Heading>
      {/* content */}
    </Dialog>
  </Modal>
</ModalOverlay>
```

**Form components structure:**
```tsx
<TextField className="space-y-1.5">
  <Label className="text-sm font-medium">...</Label>
  <Input className="..." />
  <Text slot="description">...</Text>
  <Text slot="errorMessage">...</Text>
</TextField>
```

**ComboBox/Select structure:**
```tsx
<ComboBox>
  <Label>...</Label>
  <Group>
    <Input />
    <Button><ChevronDown /></Button>
  </Group>
  <Popover className="w-[var(--trigger-width)]">
    <ListBox>
      <ListBoxItem textValue="...">...</ListBoxItem>
    </ListBox>
  </Popover>
</ComboBox>
```

### Key Practices

- Use `slot` prop to connect related elements (`slot="title"`, `slot="description"`, `slot="errorMessage"`)
- Use `textValue` prop on ListBoxItem for accessibility when content is complex
- Use `isDismissable` on ModalOverlay for click-outside-to-close behavior
- Use `onOpenChange` for controlled modal state
- Use `allowsCustomValue` on ComboBox when users can enter values not in the list
- Use `menuTrigger="input"` on ComboBox to show dropdown on focus/input
- Popover width: use `w-[var(--trigger-width)]` to match trigger width

### Animation with Data Attributes

```tsx
<ModalOverlay className="data-[entering]:animate-fade-in data-[exiting]:animate-fade-out">
  <Modal className="data-[entering]:animate-slide-in data-[exiting]:animate-slide-out">
```

### Reusable Wrappers

Create project-specific wrappers around React Aria primitives (see `components/ui/Drawer.tsx`, `components/ui/DataTable.tsx`) to maintain consistent styling. Extend React Aria's types when adding custom props.
