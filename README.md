# AI Driven Public Health Chatbot

HealthGuide AI is a web-based public health chatbot that gives general healthcare information, prevention tips, wellness guidance, and emergency redirection. It is designed for educational support only and does not replace a qualified healthcare professional.

## Technologies Used

- Frontend: React, Vite, CSS, lucide-react icons
- Backend: Spring Boot, Java, Maven
- Database: MySQL
- AI Integration: Gemini API
- Authentication: Token-based user login/register

## Main Features

- User registration and login
- User dashboard after authentication
- AI public health chatbot
- General health guidance with short step-by-step answers
- Emergency keyword detection and urgent-care guidance
- Personal chat history for each user
- Search saved chats
- Rename and delete conversations
- Download chat as a text file

## Project Structure

```text
CHATBOT-CODEX/
+-- backend/
|   +-- src/
|   |   +-- main/
|   |       +-- java/com/healthguide/api/
|   |       |   +-- controller/
|   |       |   +-- dto/
|   |       |   +-- entity/
|   |       |   +-- repository/
|   |       |   +-- service/
|   |       |   +-- HealthGuideApplication.java
|   |       +-- resources/
|   |           +-- application.properties
|   +-- .env
|   +-- pom.xml
|   +-- README.md
+-- src/
|   +-- main.jsx
|   +-- styles.css
+-- index.html
+-- package.json
+-- README.md
```

## Environment Setup

Create or update `backend/.env` with your local values:

```env
APP_NAME=HealthGuide API
ENVIRONMENT=development
FRONTEND_ORIGIN=http://127.0.0.1:3001

MYSQL_HOST=127.0.0.1
MYSQL_PORT=3307
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=healthguide

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash

AUTH_SECRET_KEY=change-this-healthguide-secret
```

## Database Setup

Open MySQL Workbench and run:

```sql
CREATE DATABASE healthguide CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Spring Boot creates or updates the required tables automatically when the backend starts.

## Run Backend

Open a terminal:

```powershell
cd C:\Users\Nivetha\OneDrive\Desktop\CHATBOT-CODEX\backend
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

Open another terminal:

```powershell
cd C:\Users\Nivetha\OneDrive\Desktop\CHATBOT-CODEX
npm.cmd run dev -- --host 127.0.0.1 --port 3001
```

Open in browser:

```text
http://127.0.0.1:3001
```

Use `127.0.0.1` instead of `localhost` so it matches the backend CORS configuration.

## API Quick Test

Health:

```text
GET http://127.0.0.1:8000/health
```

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
2. Start the Spring Boot backend.
3. Start the React frontend.
4. Open `http://127.0.0.1:3001`.
5. Register with a new email and password.
6. Ask a public health question such as `How can I prevent dengue?`.
7. Check that the chatbot gives a short step-by-step answer.
8. Search recent chat history.
9. Rename, delete, or download a conversation.
10. Logout and login again to confirm the user's chat history is preserved.

## Safety Note

This chatbot provides general public health information only. It does not diagnose, prescribe medicine, or replace a doctor. For urgent symptoms such as breathing difficulty, chest pain, severe bleeding, unconsciousness, or other serious warning signs, users should contact local emergency services immediately.

## Future Enhancements

- Add multilingual chatbot support
- Add admin analytics dashboard
- Add verified public health source links
- Add PDF chat export
- Add appointment or helpline information
