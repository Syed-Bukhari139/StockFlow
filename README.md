# StockFlow — Inventory & Order Management Platform

A full-stack web application for managing products, inventory, customers, and orders in one place.

## Live Demo

**Live Application:** https://stockflow-1j6l.netlify.app

## About the Project

StockFlow is an inventory and order management platform designed to help businesses manage their products, monitor stock levels, maintain customer records, and process orders.

The application includes JWT authentication, role-based access control, stock movement tracking, and audit logging.

## Features

- User registration and login with JWT authentication
- Role-based access control
- Dashboard with business analytics
- Product and category management
- Inventory and stock movement tracking
- Customer management
- Order creation and management
- Order status updates and cancellation
- Automatic stock deduction and restoration
- Order search and date range filtering
- Audit logs for tracking important actions
- Responsive frontend layout

## Application Screenshots

### Dashboard
![StockFlow Dashboard](screenshots/dashboard.png)

### Products
![Product Management](screenshots/products.png)

### Stock Management
![Stock Management](screenshots/stock-management.png)

### Customers
![Customer Management](screenshots/customers.png)

### Orders
![Order Management](screenshots/orders.png)

### Audit Logs
![Audit Logs](screenshots/audit-logs.png)

## Technology Stack

### Frontend
- React 19
- TypeScript
- Tailwind CSS 4
- Vite
- Axios
- Lucide React

### Backend
- Node.js
- Express.js 5
- PostgreSQL
- JSON Web Tokens (JWT)
- bcrypt
- dotenv

### Testing
- Jest
- Supertest

### Deployment
- Frontend: Netlify
- Backend: Render
- Database: Neon PostgreSQL

## Database Structure

StockFlow uses PostgreSQL with the following tables:

- companies
- users
- categories
- products
- stock_movements
- customers
- orders
- order_items
- audit_logs

## Project Structure

```text
StockFlow/
├── client/
│   └── src/
│       ├── api/
│       ├── pages/
│       └── services/
├── server/
│   ├── config/
│   ├── database/
│   ├── middleware/
│   ├── routes/
│   └── tests/
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- PostgreSQL

### 1. Clone the repository

```bash
git clone https://github.com/Syed-Bukhari139/StockFlow.git
cd StockFlow
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file in the server directory using `.env.example` as a template.

Configure the following environment variables:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=your_database_name
JWT_SECRET=your_long_random_secret
```

Configure your PostgreSQL database and apply the schema from:

`server/database/schema.sql`

Start the backend:

```bash
npm run dev
```

### 3. Set up the frontend

Open a second terminal:

```bash
cd client
npm install
```

Create a `.env` file inside the client directory:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

### 4. Run Backend Tests

From the server directory:

```bash
npm test
```

## Security

- Password hashing using bcrypt
- JWT-based authentication
- Role-based access control
- Environment variables for sensitive configuration
- Protected API routes

## Author

**Syed Bukhari**

GitHub: https://github.com/Syed-Bukhari139

Portfolio: https://syed-bukhari139.github.io/Portfolio-Website/

---

Built as a full-stack portfolio project.
