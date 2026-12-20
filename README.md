# BorrowWise AI

An AI-powered borrowing capacity comparison platform built for mortgage brokers. BorrowWise AI helps brokers evaluate a client's financial position and compare borrowing capacity across multiple lenders using their individual lending policies.

## 1. Project Overview

BorrowWise AI simplifies the process of estimating how much a client can borrow from different lenders.

A broker enters the client's financial details, including income, rental income, expenses, existing debts, credit card limits, and loan term.

The application calculates borrowing capacity for three lenders, compares their results, and provides a transparent breakdown of the calculations.

It also includes an AI assistant that answers questions about borrowing scenarios using the actual backend calculation engine rather than independently generating financial figures.

**Target users:** Mortgage brokers and lending professionals.

## 2. Key Features

- **Client Financial Assessment:** Enter income, expenses, rental income, liabilities, dependants, and other financial information.
- **Multi-Lender Comparison:** Compare borrowing capacity across three lenders with different lending policies.
- **Calculation Breakdown:** View servicing limits, DTI limits, monthly repayments, and other calculation details.
- **Scenario Management:** Save, reopen, edit, and recalculate client scenarios.
- **AI-Powered Assistant:** Ask questions about borrowing capacity and explore what-if scenarios using Gemini.
- **Lender Administration:** Manage lender-specific policy assumptions through an admin interface.
- **PDF Export:** Export a client-facing borrowing comparison report.
- **AI Evaluation:** Includes a sample evaluation set for checking AI assistant behaviour.
- **AI Call Logging:** Records relevant AI request metadata for monitoring and evaluation.

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js, NestJS, TypeScript |
| API | REST |
| Database | PostgreSQL |
| ORM | Prisma |
| AI Integration | Google Gemini |
| Testing | Vitest |

## 4. Application Architecture

The application follows a frontend-backend architecture.

```text
                 Broker
                    |
                    v
            Next.js Frontend
                    |
               REST API
                    |
                    v
             NestJS Backend
                    |
          ---------------------
          |         |         |
          v         v         v
      Calculator  Prisma    Gemini AI
          |         |         |
          |         v         |
          |     PostgreSQL    |
          |                   |
          <---- Tool Call ----
```

### Borrowing Calculation Flow

1. The frontend collects and validates client financial information.
2. The frontend sends the information to the NestJS API.
3. The backend retrieves lender policies from PostgreSQL.
4. The shared TypeScript calculator evaluates the client's borrowing capacity for each lender.
5. The API returns the maximum borrowing amount, applicable limit, monthly repayment, and calculation breakdown.
6. The frontend displays the comparison.

### Calculation Approach

Two major limits are evaluated for each lender:

**Servicing Limit**

Estimates how much the client can repay based on their available monthly surplus and an assessment interest rate that includes the lender's buffer.

**Debt-to-Income (DTI) Limit**

Calculates the maximum additional borrowing allowed under the lender's debt-to-income policy.

The final borrowing capacity is the lower of the two limits:

```text
Maximum Borrowing =
    MIN(Servicing Limit, DTI Limit)

Final Amount =
    FLOOR(Maximum Borrowing / 1000) * 1000
```

The monthly repayment is calculated using the actual interest rate rather than the buffered assessment rate.

## 5. Main Design Decisions and Trade-offs

### 5.1 Separate Calculation Engine

The borrowing calculation is implemented as a separate TypeScript function instead of placing financial logic inside controllers or frontend components.

**Why:**
- Keeps business logic independent of the UI and database.
- Makes calculations easier to test.
- Allows the backend API and AI tool to reuse the same calculation logic.
- Reduces the risk of inconsistent results.

**Trade-off:** The calculation function requires clearly defined input and output types, and the API must validate inputs before calling it.

### 5.2 Database-Driven Lender Policies

Lender-specific assumptions are stored in PostgreSQL instead of hardcoding separate calculation formulas for every lender.

**Why:**
- Different lenders can have different interest rates and lending limits.
- Policies can be updated without changing the core calculator.
- New lenders can be introduced using configuration data.

**Trade-off:** Database migrations, seed data, and policy validation need to be maintained carefully.

### 5.3 Backend-Owned Calculations

The frontend collects input and displays results. It does not independently calculate borrowing capacity.

**Why:**
- The backend remains the source of truth.
- Financial calculations are consistent across the application.
- The same logic can be reused by other clients and AI tools.

### 5.4 AI Tool Calling Instead of AI-Generated Financial Numbers

The Gemini assistant uses a calculator tool to obtain numerical results.

The AI is responsible for interpreting questions and explaining results. The backend calculator is responsible for producing verified figures.

**Why:**
- Reduces the risk of fabricated financial numbers.
- Keeps financial calculations deterministic.
- Supports what-if comparisons using updated inputs.

**Trade-off:** AI responses depend on the availability and latency of the external Gemini service. Normal calculation functionality should remain independent of AI availability.

## 6. Local Setup and Installation

### Prerequisites

- Node.js 24 or a compatible version supported by the project dependencies.
- npm.
- PostgreSQL database.
- Google Gemini API key for AI functionality.
- Git.

Check installed versions:

```bash
node -v
npm -v
```

### Step 1: Clone the Repository

```bash
git clone https://github.com/omprakashtnv/borrowwise-ai
```

### Step 2: Install Dependencies

Install dependencies using the package manager and workspace configuration provided by the repository.

If the project uses separate package files:

```bash
cd backend
npm install

cd ../frontend
npm install
```

### Step 3: Configure Environment Variables

Create local environment files using the supplied examples:

```text
backend/.env
frontend/.env
```

Backend configuration generally includes:

```env
DATABASE_URL="YOUR_POSTGRESQL_CONNECTION_STRING"
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

Frontend configuration should contain the public backend API URL, using the variable name expected by the frontend code.

For example:

```env
NEXT_PUBLIC_API_URL="http://localhost:BACKEND_PORT"
```

**Security:**
- Never commit `.env` or `.env.local` files.
- Never expose Gemini API keys or database credentials in frontend variables.
- Configure production secrets through the hosting provider's environment settings.

### Step 4: Configure PostgreSQL

Create a PostgreSQL database and configure its connection string in `backend/.env`.

### Step 5: Generate Prisma Client and Apply Migrations

From the backend directory:

```bash
npx prisma generate
npx prisma migrate deploy
```

For a new local development database, use the migration and seed commands configured in the backend package scripts.

Run the project's actual seed command to insert the initial lender records.

### Step 6: Start the Application

Start the backend and frontend using their respective development scripts.

Backend:

```bash
cd backend
npm run start:dev
```

Frontend:

```bash
cd frontend
npm run dev
```

Open the frontend URL printed by the Next.js development server.

The backend URL and API port depend on the local configuration.

> Note: Verify the exact installation, migration, seed, and start commands against the current package.json files and Prisma configuration before running them. The examples above should not replace project-specific scripts.

## 7. AI Tools Usage

AI tools were used as development assistants during the implementation process.

### What AI Tools Helped With

- Understanding and breaking down the assignment requirements.
- Generating initial implementation suggestions and code scaffolding.
- Assisting with TypeScript, NestJS, Prisma, and frontend implementation.
- Helping design the Gemini tool-calling workflow.
- Debugging API integration, database connectivity, and deployment issues.
- Preparing documentation and reviewing technical decisions.

### What Was Reviewed and Changed

AI-generated implementation suggestions were reviewed against the assignment requirements.

Particular attention was given to:
- Keeping financial calculation logic in a reusable backend function.
- Using lender configuration data instead of duplicating calculation formulas.
- Ensuring the AI assistant obtains numerical results from the calculator.
- Keeping sensitive environment variables on the backend.
- Validating API inputs and handling error responses.

The implementation was tested against the supplied lender reference cases where applicable.

### What Was Rejected or Avoided

The design avoids:
- Allowing the frontend to become a separate source of financial calculations.
- Allowing the language model to independently invent borrowing amounts.
- Hardcoding sensitive API credentials in application source code.
- Claiming unverified functionality as production-ready.

AI assistance was used to accelerate development, but generated suggestions and code were reviewed and adjusted to fit the application requirements.

## 8. Assumptions and Interpretation of the Brief

The following interpretations were used while implementing the assignment:

1. **Three Lenders:** The comparison is designed around the three fictional lenders and their supplied policy assumptions.
2. **Financial Calculation:** The lower of the servicing and DTI limits determines maximum borrowing capacity.
3. **Rounding:** Maximum borrowing is rounded down to the nearest $1,000.
4. **Interest Rate Buffer:** The assessment buffer is applied to servicing calculations, while displayed repayments use the actual interest rate.
5. **AI Responsibility:** Gemini provides explanations and requests calculator tool execution for numerical comparisons.
6. **Scenario Persistence:** Saved scenarios are persisted through the backend and database.
7. **Demo Access:** The application is an assignment demonstration rather than a fully authenticated multi-user banking platform.
8. **Lender Policies:** Lender-specific assumptions are treated as configurable database records.

These interpretations should be considered assignment implementation assumptions, not universal lending rules.

## 9. Testing and Verification

The project includes automated calculator tests based on the supplied reference cases and additional edge cases.

The test strategy covers:

- Reference borrowing calculations.
- Lender-specific results.
- Zero or negative repayment capacity.
- Zero-interest edge cases.
- Input validation and calculation boundaries.
- AI evaluation scenarios.

The backend and frontend production builds have been checked during development.

Database integration, full browser workflows, Docker builds, and CI execution should be verified independently before treating them as passing.

Use the scripts configured in the package files to run the current test suite and AI evaluation.

## 10. Deployment

The application uses the following deployment architecture:

```text
           Browser
              |
              v
       Next.js Frontend
              |
              v
        Render Backend
              |
        --------------
        |            |
        v            v
   PostgreSQL     Gemini API
      (Neon)
```

## 11. Known Gaps and Future Improvements

The current application is an assignment demonstration. Before production use, I would prioritize the following improvements:

### Authentication and Authorization
- Introduce individual broker accounts.
- Implement role-based access control.
- Ensure brokers can access only their own scenarios.
- Strengthen administrative access controls.

### Financial Accuracy
- Use decimal arithmetic instead of JavaScript floating-point numbers for financial calculations.
- Document and centralize rounding rules.
- Add more boundary and integration tests.

### Lender Policy Management
- Introduce lender policy versioning.
- Maintain an audit history of policy changes.
- Allow historical scenarios to be reproduced using the policy version originally applied.

### AI Reliability
- Expand the AI evaluation dataset.
- Add stronger tool-call validation and monitoring.
- Improve retry and timeout handling.
- Track model usage and cost.

### Production Readiness
- Add centralized logging and monitoring.
- Add database backup and recovery procedures.
- Improve automated security and integration testing.
- Introduce data retention and privacy controls for client financial information.

## 12. Project Structure

```text
BorrowWise-AI/
│
├── backend/
│   ├── src/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed files
│   ├── test/
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   └── package.json
│
├── .github/
│   └── workflows/
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

The structure above is a high-level overview. Refer to the repository for the complete source tree.

## 13. Disclaimer

BorrowWise AI is an engineering demonstration built for a technical assignment.

Its borrowing estimates use fictional lender policies and simplified assumptions. The results are not financial advice, loan approval decisions, or a substitute for an actual lender's assessment.

---
