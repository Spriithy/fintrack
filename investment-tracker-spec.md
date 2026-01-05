# Investment Tracker - Project Specification

## Project Overview

Build a personal investment tracking application for a French individual investor to consolidate multiple broker portfolios, track transactions, and visualize investment performance over time.

**Current State:** Basic Streamlit app with SQLite database that ingests monthly broker reports
**Goal:** Modern, maintainable web application with better UX and visualization capabilities

## Core Requirements

### Functional Requirements

1. **Portfolio Management (CRUD)**
   - Create/view/edit/delete multiple portfolios (one per broker)
   - Each portfolio has: name, broker, currency, creation date

2. **Transaction Management**
   - Import transactions from broker reports (CSV/Excel files)
   - Manual entry of transactions
   - Transaction types: BUY, SELL, DIVIDEND, DEPOSIT, WITHDRAWAL, FEE
   - Transaction fields: date, type, symbol, quantity, price, currency, fees, notes

3. **Data Import**
   - Upload and parse broker report files (CSV/Excel)
   - Support for multiple broker formats (to be configured)
   - Validate and preview data before import
   - Handle duplicate detection

4. **Visualization & Analytics**
   - Portfolio value over time (line chart)
   - Asset allocation by sector/type (pie/donut chart)
   - Dividend income tracking (bar chart by month/year)
   - Performance metrics: total return, IRR, CAGR
   - Top holdings table
   - Transaction history table with filtering

5. **Export**
   - Export portfolio data to CSV/Excel
   - Export reports as PDF (future enhancement)

### Non-Functional Requirements

- **Single-user application** (owner only)
- **Simple authentication** (password protection is sufficient)
- **KISS principle** - prefer simplicity over enterprise features
- **Fast, responsive UI**
- **Mobile-friendly** (responsive design)
- **Easy to maintain and deploy**

## Tech Stack

### Backend
- **Framework:** FastAPI (Python)
- **Database:** SQLite with WAL mode enabled
- **ORM:** SQLAlchemy
- **Migrations:** Alembic
- **Authentication:** Simple JWT-based auth (python-jose + passlib)
- **File Processing:** pandas (for CSV/Excel parsing)
- **Validation:** Pydantic v2

### Frontend
- **Build Tool:** Vite
- **Framework:** React 18 with TypeScript
- **Routing:** TanStack Router (v1)
- **Data Fetching:** TanStack Query (v5)
- **Tables:** TanStack Table (v8)
- **UI Components:** shadcn/ui (Radix UI + Tailwind CSS)
- **Charts:** Recharts
- **Forms:** React Hook Form + Zod validation
- **Date Handling:** date-fns
- **HTTP Client:** Axios

### DevOps & Deployment
- **Hosting:** Railway or Hetzner VPS (5-10€/month)
- **Containerization:** Docker + Docker Compose
- **Backup Strategy:** Daily SQLite backups to cloud storage (rclone)
- **SSL/HTTPS:** Caddy or Traefik (auto SSL)

## Project Structure

```
investment-tracker/
├── backend/
│   ├── alembic/                    # Database migrations
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                 # FastAPI app entry point
│   │   ├── config.py               # Settings (pydantic-settings)
│   │   ├── database.py             # SQLAlchemy setup
│   │   ├── dependencies.py         # FastAPI dependencies
│   │   ├── models/                 # SQLAlchemy models
│   │   │   ├── __init__.py
│   │   │   ├── portfolio.py
│   │   │   ├── transaction.py
│   │   │   └── user.py
│   │   ├── schemas/                # Pydantic schemas
│   │   │   ├── __init__.py
│   │   │   ├── portfolio.py
│   │   │   ├── transaction.py
│   │   │   └── auth.py
│   │   ├── routers/                # API endpoints
│   │   │   ├── __init__.py
│   │   │   ├── auth.py
│   │   │   ├── portfolios.py
│   │   │   ├── transactions.py
│   │   │   ├── imports.py
│   │   │   └── analytics.py
│   │   ├── services/               # Business logic
│   │   │   ├── __init__.py
│   │   │   ├── auth_service.py
│   │   │   ├── portfolio_service.py
│   │   │   ├── transaction_service.py
│   │   │   ├── import_service.py
│   │   │   └── analytics_service.py
│   │   └── utils/
│   │       ├── __init__.py
│   │       ├── security.py
│   │       └── parsers.py          # Broker file parsers
│   ├── tests/
│   ├── requirements.txt
│   ├── Dockerfile
│   └── alembic.ini
│
├── frontend/
│   ├── src/
│   │   ├── main.tsx                # Entry point
│   │   ├── App.tsx
│   │   ├── routes/                 # TanStack Router routes
│   │   │   ├── __root.tsx
│   │   │   ├── index.tsx           # Dashboard
│   │   │   ├── login.tsx
│   │   │   ├── portfolios/
│   │   │   │   ├── index.tsx       # Portfolio list
│   │   │   │   └── $portfolioId.tsx # Portfolio detail
│   │   │   ├── transactions/
│   │   │   │   ├── index.tsx       # Transaction list
│   │   │   │   └── new.tsx         # New transaction form
│   │   │   └── import.tsx          # File import page
│   │   ├── components/
│   │   │   ├── ui/                 # shadcn/ui components
│   │   │   ├── layout/
│   │   │   │   ├── Layout.tsx
│   │   │   │   ├── Navbar.tsx
│   │   │   │   └── Sidebar.tsx
│   │   │   ├── charts/
│   │   │   │   ├── PortfolioValueChart.tsx
│   │   │   │   ├── AllocationChart.tsx
│   │   │   │   └── DividendChart.tsx
│   │   │   ├── tables/
│   │   │   │   ├── TransactionTable.tsx
│   │   │   │   └── HoldingsTable.tsx
│   │   │   └── forms/
│   │   │       ├── TransactionForm.tsx
│   │   │       └── ImportForm.tsx
│   │   ├── hooks/
│   │   │   ├── useAuth.ts
│   │   │   ├── usePortfolios.ts    # TanStack Query hooks
│   │   │   ├── useTransactions.ts
│   │   │   └── useAnalytics.ts
│   │   ├── lib/
│   │   │   ├── api.ts              # Axios client
│   │   │   ├── queryClient.ts      # TanStack Query config
│   │   │   └── utils.ts
│   │   ├── types/
│   │   │   └── index.ts            # TypeScript types
│   │   └── styles/
│   │       └── globals.css
│   ├── public/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── Dockerfile
│   └── .env.example
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Data Models

### User
```python
class User(Base):
    __tablename__ = "users"
    
    id: int (PK)
    username: str (unique)
    email: str (unique, optional)
    hashed_password: str
    created_at: datetime
```

### Portfolio
```python
class Portfolio(Base):
    __tablename__ = "portfolios"
    
    id: int (PK)
    user_id: int (FK -> users.id)
    name: str
    broker: str
    currency: str (default: "EUR")
    created_at: datetime
    updated_at: datetime
    
    # Relationships
    transactions: List[Transaction]
```

### Transaction
```python
class Transaction(Base):
    __tablename__ = "transactions"
    
    id: int (PK)
    portfolio_id: int (FK -> portfolios.id)
    date: date
    type: str (BUY, SELL, DIVIDEND, DEPOSIT, WITHDRAWAL, FEE)
    symbol: str (optional, for BUY/SELL/DIVIDEND)
    quantity: Decimal (optional)
    price: Decimal (optional)
    amount: Decimal (calculated or explicit)
    currency: str (default: "EUR")
    fees: Decimal (default: 0)
    notes: str (optional)
    created_at: datetime
    updated_at: datetime
    
    # Indexes
    - portfolio_id, date
    - portfolio_id, type
    - symbol
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login (returns JWT)
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/me` - Get current user

### Portfolios
- `GET /api/portfolios` - List all portfolios
- `POST /api/portfolios` - Create portfolio
- `GET /api/portfolios/{id}` - Get portfolio detail
- `PUT /api/portfolios/{id}` - Update portfolio
- `DELETE /api/portfolios/{id}` - Delete portfolio

### Transactions
- `GET /api/transactions?portfolio_id={id}&type={type}&from={date}&to={date}` - List transactions (with filters)
- `POST /api/transactions` - Create transaction
- `GET /api/transactions/{id}` - Get transaction
- `PUT /api/transactions/{id}` - Update transaction
- `DELETE /api/transactions/{id}` - Delete transaction
- `POST /api/transactions/bulk` - Bulk create transactions

### Imports
- `POST /api/imports/upload` - Upload broker file
- `POST /api/imports/preview` - Preview parsed data
- `POST /api/imports/confirm` - Confirm and import

### Analytics
- `GET /api/analytics/portfolio-value?portfolio_id={id}&from={date}&to={date}` - Portfolio value over time
- `GET /api/analytics/allocation?portfolio_id={id}` - Asset allocation
- `GET /api/analytics/dividends?portfolio_id={id}&from={date}&to={date}` - Dividend income
- `GET /api/analytics/performance?portfolio_id={id}` - Performance metrics
- `GET /api/analytics/holdings?portfolio_id={id}` - Current holdings

### Export
- `GET /api/export/transactions?portfolio_id={id}&format={csv|xlsx}` - Export transactions
- `GET /api/export/portfolio?portfolio_id={id}&format={csv|xlsx}` - Export portfolio data

## Key Features to Implement

### Phase 1 - MVP (Week 1-2)
1. ✅ Project setup (backend + frontend)
2. ✅ Database models and migrations
3. ✅ Basic authentication
4. ✅ Portfolio CRUD endpoints + UI
5. ✅ Transaction CRUD endpoints + UI
6. ✅ Basic dashboard with portfolio list

### Phase 2 - Core Features (Week 3-4)
1. ✅ File import functionality (CSV parsing)
2. ✅ Transaction table with TanStack Table
3. ✅ Basic analytics endpoints
4. ✅ Portfolio value chart
5. ✅ Asset allocation chart

### Phase 3 - Polish (Week 5+)
1. ✅ Dividend tracking and charts
2. ✅ Performance metrics
3. ✅ Export functionality
4. ✅ Mobile responsiveness
5. ✅ Deployment setup
6. ✅ Backup automation

## Development Guidelines

### Backend Best Practices
1. Use Pydantic models for all request/response validation
2. Keep business logic in service layer, not in routers
3. Use dependency injection for database sessions
4. Write unit tests for services
5. Use environment variables for configuration
6. Enable CORS properly for local development

### Frontend Best Practices
1. Use TanStack Query for all API calls (no useState for server state)
2. Colocate queries with components when possible
3. Use optimistic updates for mutations
4. Implement proper error boundaries
5. Use React Hook Form for all forms
6. Validate with Zod on client side
7. Keep components small and focused

### Database
1. Enable WAL mode for SQLite
2. Create indexes on foreign keys and frequently queried fields
3. Use transactions for bulk operations
4. Regular backups (daily automated)

## Configuration & Environment Variables

### Backend (.env)
```bash
# App
APP_NAME=Investment Tracker
SECRET_KEY=<generate-random-key>
DEBUG=False

# Database
DATABASE_URL=sqlite:///./investment_tracker.db

# Auth
ACCESS_TOKEN_EXPIRE_MINUTES=30
ALGORITHM=HS256

# CORS
ALLOWED_ORIGINS=http://localhost:5173,https://yourdomain.com

# File Upload
MAX_UPLOAD_SIZE=10485760  # 10MB
ALLOWED_EXTENSIONS=.csv,.xlsx,.xls
```

### Frontend (.env)
```bash
VITE_API_URL=http://localhost:8000/api
```

## Deployment Instructions

### Using Docker Compose (Recommended for VPS)

1. Clone repository
2. Create `.env` files for backend and frontend
3. Run: `docker-compose up -d`
4. Setup Caddy for automatic SSL
5. Configure backup cron job

### Using Railway

1. Connect GitHub repository
2. Add environment variables
3. Enable persistent volume for SQLite file
4. Deploy

## Testing Strategy

### Backend
- Unit tests for services (pytest)
- Integration tests for API endpoints
- Test database operations with in-memory SQLite

### Frontend
- Component tests (Vitest + React Testing Library)
- E2E tests for critical flows (Playwright) - optional

## Security Considerations

1. **Authentication**: JWT with refresh tokens
2. **Password**: Bcrypt hashing
3. **HTTPS**: Required in production
4. **CORS**: Whitelist frontend domain only
5. **File Upload**: Validate file types and size limits
6. **SQL Injection**: Use parameterized queries (SQLAlchemy handles this)
7. **XSS**: React escapes by default, but be careful with dangerouslySetInnerHTML

## Future Enhancements (Not in MVP)

- Multi-user support with user management
- Real-time stock price fetching (API integration)
- Tax reporting features
- Currency conversion with historical rates
- Email notifications for dividends
- Portfolio benchmarking against indices
- Goal tracking (e.g., "reach €100k by 2025")

## Notes for Claude Code

### Getting Started
1. Start with backend setup: FastAPI project structure, database models, basic CRUD
2. Then frontend setup: Vite + React + TanStack Router
3. Implement authentication first (backend + frontend)
4. Build features incrementally: portfolios → transactions → analytics

### Key Libraries to Install

**Backend:**
```bash
fastapi
uvicorn[standard]
sqlalchemy
alembic
pydantic[email]
pydantic-settings
python-jose[cryptography]
passlib[bcrypt]
python-multipart
pandas
openpyxl
```

**Frontend:**
```bash
@tanstack/react-router
@tanstack/react-query
@tanstack/react-table
react-hook-form
zod
axios
recharts
date-fns
@radix-ui/react-* (various components)
tailwindcss
```

### shadcn/ui Setup
Run `npx shadcn-ui@latest init` and install components as needed:
- button, input, label, select, table, card, dialog, dropdown-menu, etc.

### First Steps
1. Set up the project structure as outlined above
2. Initialize backend with FastAPI + SQLAlchemy
3. Create database models
4. Generate initial migration with Alembic
5. Set up frontend with Vite + TanStack Router
6. Create basic layout and navigation
7. Implement login page and auth flow
8. Build portfolio management (CRUD)
9. Build transaction management
10. Add analytics and charts

### Testing During Development
- Backend: `uvicorn app.main:app --reload` (port 8000)
- Frontend: `npm run dev` (port 5173)
- Access at: http://localhost:5173

---

## Questions to Clarify During Development

1. Broker file formats - provide sample files for parsing logic
2. Specific metrics calculations (IRR, CAGR formulas)
3. Preferred date formats and currency symbols
4. Any specific broker-specific fields to track

---

**This specification should give Claude Code everything needed to start building the application. Adjust as needed based on feedback during development.**
