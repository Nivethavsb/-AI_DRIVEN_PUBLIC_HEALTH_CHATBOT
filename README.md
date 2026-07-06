# AI Driven Public Health Chatbot

HealthGuide AI is a public-health chatbot project with a React frontend, Spring Boot backend, and MySQL database. The chatbot gives general health education, prevention tips, wellness guidance, and emergency redirection. It does not diagnose or replace a healthcare professional.

## What Is What

- `frontend/` is the React + Vite web app that users open in the browser.
- `backend/` is the Spring Boot API that handles login, chat, saved sessions, Gemini replies, and database access.
- MySQL is the database. The backend connects to it using values from `backend/.env` or defaults in `backend/src/main/resources/application.properties`.
- `README.md` at the root is the main project guide.

## Project Structure

```text
AI_DRIVEN_PUBLIC_HEALTH_CHATBOT/
|-- frontend/
|   |-- src/
|   |   |-- main.jsx
|   |   `-- styles.css
|   |-- index.html
|   |-- package.json
|   |-- package-lock.json
|   `-- README.md
|-- backend/
|   |-- src/main/java/com/healthguide/api/
|   |   |-- config/
|   |   |-- controller/
|   |   |-- dto/
|   |   |-- entity/
|   |   |-- exception/
|   |   |-- repository/
|   |   |-- service/
|   |   `-- HealthGuideApplication.java
|   |-- src/main/resources/application.properties
|   |-- .env.example
|   |-- pom.xml
|   `-- README.md
|-- .gitignore
`-- README.md
```

## Ports

- Frontend: `http://127.0.0.1:5173`
- Backend API: `http://127.0.0.1:8000`
- MySQL: `127.0.0.1:3307` by default in this project

## Database Connection

Create `backend/.env` from `backend/.env.example` and update your local MySQL password:

```env
APP_NAME=HealthGuide API
ENVIRONMENT=development
FRONTEND_ORIGIN=http://127.0.0.1:5173

MYSQL_HOST=127.0.0.1
MYSQL_PORT=3307
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=healthguide

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash

AUTH_SECRET_KEY=change-this-healthguide-secret
```

Open MySQL Workbench and run this once:

```sql
CREATE DATABASE healthguide CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Spring Boot creates or updates the required tables automatically when the backend starts.

## Run Backend

Open a terminal from the project root:

```powershell
cd backend
mvn spring-boot:run
```

Health check:

```text
http://127.0.0.1:8000/health
```

Expected response:

```json
{"status":"ok"}
```

## Run Frontend

Open another terminal from the project root:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open:

```text
http://127.0.0.1:5173
```

## API Quick Test

Register:

```text
POST http://127.0.0.1:8000/api/auth/register
Content-Type: application/json
```

```json
{
  "email": "testuser@gmail.com",
  "password": "test1234"
}
```

Chat:

```text
POST http://127.0.0.1:8000/api/chat
Content-Type: application/json
Authorization: Bearer <access_token>
```

```json
{
  "message": "How can I prevent dengue?",
  "session_id": null
}
```

## Demo Flow

1. Start MySQL.
2. Start the Spring Boot backend from `backend/`.
3. Start the React frontend from `frontend/`.
4. Open `http://127.0.0.1:5173`.
5. Register or login.
6. Ask a public health question.
7. Check saved chat history, search, rename, delete, download, and logout.

## Safety Note

This chatbot provides general public health information only. It does not diagnose, prescribe medicine, or replace a doctor. For urgent symptoms such as breathing difficulty, chest pain, severe bleeding, unconsciousness, or other serious warning signs, users should contact local emergency services immediately.
