StockFlow — Inventory & Order Management Platform

StockFlow is a full-stack inventory and order management application designed to help businesses manage products, monitor stock levels, handle customer orders, and track inventory activity.

Features

User authentication with JWT

Role-based access control (Admin, Manager, Staff)

Product and category management

Stock management and movement history

Customer management

Order creation and status management

Automatic stock deduction and restoration

Dashboard analytics

Audit logs

Company-level data isolation

Tech Stack

Frontend

React

TypeScript

Tailwind CSS

Lucide React

Vite

Backend

Node.js

Express.js

PostgreSQL

JWT Authentication

bcrypt

Project Structure

StockFlow/
├── client/       # React frontend
└── server/       # Express backend

Getting Started

Frontend

cd client
npm install
npm run dev

Backend

cd server
npm install
npm run dev

Configure your backend environment variables in server/.env before starting the backend.

Never commit your .env file or expose your database credentials or JWT secret.

Project Status

The backend core APIs and initial frontend dashboard have been implemented. Frontend API integration, automated testing, and deployment are planned next.

Author

Syed Bukhari

GitHub: Syed-Bukhari139
