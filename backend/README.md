# HealthGuide Backend

Spring Boot backend for the public healthcare chatbot.

The API keeps the same routes used by the current React frontend:

- `GET /health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/chat`
- `GET /api/sessions`
- `GET /api/sessions/{session_id}`
- `PATCH /api/sessions/{session_id}`
- `DELETE /api/sessions/{session_id}`

## 1. Create the MySQL database

Open MySQL Workbench and run:

```sql
CREATE DATABASE healthguide CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## 2. Configure environment variables

The Spring Boot app imports the existing `.env` file from this folder:

```properties
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3307
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=healthguide
FRONTEND_ORIGIN=http://127.0.0.1:3001
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
AUTH_SECRET_KEY=change-this-healthguide-secret
```

Do not commit `.env`.

## 3. Install required tools

Install:

- JDK 17 or newer
- Maven

Check them:

```powershell
java -version
mvn -version
```

## 4. Run the API

From this folder:

```powershell
cd backend
mvn spring-boot:run
```

Open:

```text
http://127.0.0.1:8000/health
```

The server runs on port `8000`, so the existing frontend can continue using `http://127.0.0.1:8000`.

## Notes

- Spring Boot auto-creates or updates the MySQL tables with `spring.jpa.hibernate.ddl-auto=update`.
- The Spring Boot entry point is `src/main/java/com/healthguide/api/HealthGuideApplication.java`.
- If the Gemini key is missing or invalid, the API falls back to safe built-in public health replies.
