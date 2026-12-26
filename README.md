# LibraSphere - Library Management System

A full-stack Library Management System built with **React.js**, **Node.js**, **Express.js**, and **MySQL**, featuring separate **Admin** and **Student** panels.

## Tech Stack
- **Frontend:** React.js (Vite), React Router DOM, Axios, Recharts, React Icons, Plain CSS (Dark Theme)
- **Backend:** Node.js, Express.js, MySQL2, JWT, bcrypt, Multer, PDFKit, ExcelJS, express-validator, express-rate-limit
- **Database:** MySQL Community Server (`library_management`)

## Installation & Setup

### 1. Database Setup
1. Ensure MySQL Community Server is running on `localhost:3306`.
2. Import the schema and sample data:
   ```sql
   SOURCE database/library_management.sql;
   ```
   (Or run the contents of `database/library_management.sql` in MySQL Workbench / CLI.)

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your MySQL password and a strong JWT_SECRET
npm install
npm run seed
npm start
```
The backend API will run on `http://localhost:5000`.

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The frontend will run on `http://localhost:5173`.

## Screenshots

### Login Page
![Login Page](docs/screenshots/login.png)

### Student Registration
![Student Registration](docs/screenshots/register.png)

## Default Seeded Accounts
- **Admin:** `admin@library.local` / `Admin@12345` (or the values set in `backend/.env`)
- **Student:** `aarav.sharma@student.local` / `Student@123`
- New students can also register directly at `/register`.
