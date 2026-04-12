# SmileFlow Dental Suite

## Project Overview
A complete Dental Clinic Management System tailored for the Kenyan market.

## Setup Instructions

### Backend (Django)
1. Navigate to `backend/`.
2. Create a virtual environment: `python -m venv venv`.
3. Activate it: `venv\Scripts\activate` (Windows) or `source venv/bin/activate` (Mac/Linux).
4. Install dependencies: `pip install -r requirements.txt`.
5. Create `.env` file from `.env.example` and update variables.
6. Run migrations: `python manage.py migrate`.
7. Create superuser: `python manage.py createsuperuser`.
8. Start the development server: `python manage.py runserver`.

### Frontend (React)
1. Navigate to `frontend/`.
2. Install dependencies: `npm install`.
3. Create `.env` file from `.env.example`.
4. Start the development server: `npm run dev`.

### Docker (Optional but Preferred)
1. Ensure Docker Desktop is running.
2. Run `docker-compose up --build`.

## Architecture
- **Backend:** Django with Clean Architecture / App-based structure.
- **Frontend:** React + TypeScript with TanStack Query and shadcn/ui.
- **Real-time:** Django Channels + Redis for the waiting room dashboard.
- **Background Tasks:** Celery + Redis for SMS reminders and KRA eTIMS sync.
