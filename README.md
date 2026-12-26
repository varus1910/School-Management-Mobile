# 📚 EduManage – School Management (Mobile App)

A mobile app that connects a school's **admins, teachers, students and parents**: classes, timetables, exams, attendance, grades, assignments, tuition payment, real-time chat and an AI assistant.

## 🎬 Demo Video
https://www.youtube.com/watch?v=UiBqcc9TUSE

## 📱 Screenshots

### Login & Admin
<p>
<img src="docs/screenshots/login.jpg" width="24%" alt="Login" />
<img src="docs/screenshots/admin-home.jpg" width="24%" alt="Admin dashboard" />
<img src="docs/screenshots/admin-menu.jpg" width="24%" alt="Admin management menu" />
<img src="docs/screenshots/admin-fees.jpg" width="24%" alt="Fee management" />
</p>
<p>
<img src="docs/screenshots/admin-events.jpg" width="24%" alt="Events" />
<img src="docs/screenshots/admin-ai.jpg" width="24%" alt="AI assistant" />
</p>

### Teacher
<p>
<img src="docs/screenshots/teacher-home.jpg" width="24%" alt="Teacher home" />
<img src="docs/screenshots/teacher-classes.jpg" width="24%" alt="Teaching classes" />
</p>

### Student
<p>
<img src="docs/screenshots/student-home.jpg" width="24%" alt="Student home" />
<img src="docs/screenshots/student-assignments.jpg" width="24%" alt="Assignments" />
<img src="docs/screenshots/student-timetable.jpg" width="24%" alt="Timetable" />
</p>

### Parent
<p>
<img src="docs/screenshots/parent-home.jpg" width="24%" alt="Parent home" />
<img src="docs/screenshots/parent-fees.jpg" width="24%" alt="Paying a child's tuition" />
</p>

## ✨ Features

| Role | What they can do |
|---|---|
| **Admin** | Manage users, roles, classes, subjects, timetables, exam schedules, fees, events and courses; dashboard and reports |
| **Teacher** | Teaching schedule, attendance, grades, assignments, lessons, approve leave requests |
| **Student** | Timetable, results, attendance, submit homework, courses, pay tuition |
| **Parent** 🆕 | Follow each child's results, attendance, timetable, exams and homework; pay tuition; send leave requests |

Shared: real-time chat (direct and group), notifications, AI assistant.

**Recently added**
- Parent role, linked to one or more children; the API checks the parent–child relation before returning data.
- Parent tuition payment by QR code, leave requests, homework tracker.
- Direct file upload to Cloudinary with a signed request and a progress bar; the API only stores the verified file.

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Mobile | React Native 0.81, Expo SDK 54, Expo Router, TypeScript, NativeWind, Zustand, Axios |
| Backend | .NET 8, ASP.NET Core Web API, Entity Framework Core, ASP.NET Identity + JWT, SignalR |
| Data | PostgreSQL (Neon) with pgvector, Firebase Firestore (chat) |
| AI | Google Gemini + Semantic Kernel (function calling, RAG over uploaded documents) |
| Services | SePay (QR payment + webhook), Cloudinary (files), Firebase Cloud Messaging |
| Observability | Serilog, OpenTelemetry, Jaeger, Prometheus, Grafana, health check at `/health` |
| Security & DevOps | JWT, role-based access control, Cloudflare WAF (rate limiting, DDoS protection), Docker, GitHub Actions CI/CD, Azure App Service |

API responses use an envelope: HTTP `200` with the real status inside the body (for example `50200`, `50404`). The app's Axios interceptor unwraps it.

## 🏗️ Architecture

`Mobile app → Cloudflare WAF → ASP.NET Core API (Controller → Service → Repository) → PostgreSQL`, with Firestore for real-time chat and SignalR for payment status.

**Deployment:** the backend runs on **Azure App Service**, deployed by **GitHub Actions** (CI/CD).

<img width="800" alt="System architecture" src="https://github.com/user-attachments/assets/e18116d9-2913-4a67-ab4f-e4f983a985f2" />

## ⚙️ Run Locally

**You need:** [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0), [Node.js LTS](https://nodejs.org), Git, and either an Android emulator or the **Expo Go** app on a phone.

```bash
git clone https://github.com/varus1910/School-Management-Mobile.git
cd School-Management-Mobile/code
```

### 1. Backend

Create `be/School_Management.API/School_Management.API/appsettings.Development.json` (ignored by Git, never commit it):

```json
{
  "ConnectionStrings": { "NeonConnectionString": "Host=...;Database=...;Username=...;Password=..." },
  "Jwt": { "Key": "a-long-random-secret", "Issuer": "...", "Audience": "..." },
  "Cloudinary": { "CloudName": "...", "ApiKey": "...", "ApiSecret": "..." },
  "Firebase": { "ProjectId": "...", "Config": "<service account JSON as a string>" },
  "Gemini": { "ApiKey": "..." },
  "Sepay": { "ApiKey": "..." },
  "SolarMonitor": { "ApiUrl": "...", "ApiKey": "..." }
}
```

```bash
cd be/School_Management.API
dotnet run --project School_Management.API
```

The API runs at `http://localhost:5196` (Swagger: `/swagger`). Database migrations are applied automatically on startup.

### 2. Mobile app

Create `fe/.env.local`:

```bash
# Pick the line that matches your setup
API_URL=http://10.0.2.2:5196/api          # Android emulator
# API_URL=http://<your-LAN-IP>:5196/api   # real phone on the same Wi-Fi
# API_URL=https://student-management-api-bbfdh3f8agg0gehg.indonesiacentral-01.azurewebsites.net/api   # deployed API on Azure

EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

```bash
# from the code/ folder
cd fe
npm install
npx expo start
```

Press `a` to open the Android emulator, or scan the QR code with Expo Go.

- **Real phone:** start the API with `--urls http://0.0.0.0:5196` added, so it accepts connections from your network.
- **Expo Go:** push notifications are not supported on Android (Expo SDK 53+). The warning can be dismissed; use a development build to test push.
- **SePay webhook:** SePay needs a public URL, for example `cloudflared tunnel --url http://localhost:5196`.
- Accounts are created by an admin; there is no self sign-up.

### 3. Monitoring (optional, needs Docker)

```bash
cd be
docker compose up -d jaeger prometheus grafana otel-collector
```

Grafana `http://localhost:3005` · Prometheus `http://localhost:9090` · Jaeger `http://localhost:16686`

## 👥 Team
- Le Anh Tuan – Backend Developer
- Nguyen Xuan Nhat Minh – Frontend Developer
