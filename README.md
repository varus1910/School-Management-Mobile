# 📚 EduManage – School Management System

EduManage connects a school's **admins, teachers, students and parents** in one system: classes, timetables, exam schedules, attendance, grades, homework, online courses, tuition payment by QR code, real-time chat and an AI assistant that answers questions from live school data.

It ships as **two clients on one backend**:

- 📱 **Mobile app** – React Native + Expo (Android / iOS)
- 💻 **Web app** – React + Vite, a responsive admin-style dashboard for all four roles
- ⚙️ **Backend** – ASP.NET Core 8 REST API + PostgreSQL, deployed on Azure

## 🎬 Demo Video
https://www.youtube.com/watch?v=UiBqcc9TUSE

---

## 📊 The project in numbers

| | |
|---|---|
| **REST API endpoints** | **171** (80 GET · 38 POST · 32 PATCH · 18 DELETE · 3 PUT) across **30 controllers** |
| **Database** | **42 tables** in PostgreSQL, **75 EF Core migrations**, pgvector extension for AI search |
| **Backend layers** | 70 services · 58 repositories · 143 DTOs · ~22,000 lines of C# |
| **Roles** | 4 roles (Admin, Teacher, Student, Parent), every endpoint guarded by role-based access |
| **Mobile app** | 143 screens · ~43,000 lines of TypeScript |
| **Web app** | 40+ pages for 4 roles · ~11,000 lines of TypeScript |
| **Third-party services** | Gemini AI, SePay, Cloudinary, Firebase, Cloudflare, Azure |

---

## ✨ Features by role

| Role | What they can do |
|---|---|
| **Admin** | Dashboard with school-wide metrics (students, revenue, attendance rate, grade distribution) and a PDF report · manage users and roles · students, teachers, parents and parent–child links · classes, subjects, timetables, exam schedules with rooms and invigilators · fees per class or per student and payment tracking · approve or reject teacher courses · events · send notifications · set the current school year and term · teach the AI new regulations by uploading documents |
| **Teacher** | Weekly teaching schedule · homeroom attendance (present / late / absent) with weekly statistics · enter grades by score type or for the whole class at once · create assignments and grade submissions · build online courses (lessons, videos, exercises) · review parents' leave requests · invigilation schedule · colleagues list |
| **Student** | Timetable · homework: submit, resubmit, see score and status · report card by subject · monthly attendance · exam schedule with room and candidate number · enrol in courses · pay tuition by QR code · events |
| **Parent** | Switch between children · follow each child's grades, attendance, timetable, exams and homework · pay tuition for a child by QR code · send leave requests with a photo and track approval |
| **Everyone** | Real-time chat (direct and group) · in-app notifications · AI assistant · profile and avatar · change password |

---

## 🚀 Technical highlights

**1. AI assistant that reads live data (Gemini + Semantic Kernel)**
- Uses **function calling** with one plugin per role (`AdminPlugin`, `TeacherPlugin`, `StudentPlugin`, `ParentPlugin`), so the AI calls real queries – "my grades this term", "my teaching schedule" – instead of guessing.
- Each plugin only exposes data that role is allowed to see; a parent can only ask about their own children.
- **RAG**: admins upload school regulations, the text is embedded and stored in PostgreSQL with **pgvector**, and the most relevant passages are added to the prompt.
- Chat history is saved per user; the apps type the answer out word by word.

**2. Hybrid real-time chat**
- **PostgreSQL is the source of truth**; every new message is mirrored to **Firebase Firestore**, which pushes it instantly to the apps.
- Unread counters per member, **sending → sent → seen** status, message recall, group chats with avatar, rename, add members and leave.
- The API issues a Firebase custom token at login, so clients read Firestore with the same identity as the API.

**3. Tuition payment with SePay QR**
- The API creates an order and a VietQR code; SePay calls a **webhook** when the bank transfer arrives, and the API verifies and marks the fee as paid.
- **SignalR** (`/paymentHub`) pushes the result to the open payment screen in real time.
- A background `PaymentCleanUpService` removes unpaid orders after 10 minutes.
- Parents can pay on behalf of a child; the payment records who paid.

**4. Direct, signed file uploads**
- The API signs an upload request, the client uploads straight to **Cloudinary** with a progress bar, then the API verifies the uploaded file before saving it.
- Large files never pass through the API server. Used for avatars, homework, assignment files, leave request photos and group avatars.

**5. Security**
- ASP.NET Identity + **JWT access tokens with refresh tokens** stored in the database.
- **Role-based authorization** on every endpoint, plus an ownership check whenever a parent opens a child's data (prevents IDOR).
- **Status code obfuscation (envelope pattern):** every response is HTTP `200`; the real status lives in the body (`200 → 50200`, `404 → 50404`) to make automated API scanning harder. Both clients unwrap it in an Axios interceptor.
- **Cloudflare WAF** in front of the API (rate limiting, DDoS protection). Soft delete with global query filters.

**6. Observability and operations**
- Structured logging with **Serilog**; traces and metrics with **OpenTelemetry** (HTTP requests, Npgsql queries, runtime) sent to **Jaeger** and **Prometheus**, dashboards in **Grafana**.
- **Health checks** at `/health` for the API and the database.
- Separate Development / Production configuration and Docker Compose files; **GitHub Actions** builds and deploys the backend to **Azure App Service**.

**7. Clean, layered backend**
- `Controller → Service → Repository → DbContext` for every feature, DTOs with Vietnamese validation messages, and central exception middleware instead of try/catch in controllers.

---

## 📱 Mobile app

**Login and admin dashboard** – one login for all four roles; each role lands on its own home. The admin home shows revenue, overdue fees, attendance and the latest activity.
<p align="center">
<img src="docs/screenshots/login.jpg" width="36%" alt="Mobile login" />
&nbsp;&nbsp;
<img src="docs/screenshots/admin-home.jpg" width="36%" alt="Admin dashboard on mobile" />
</p>

**School management** – the admin menu groups every management screen; fee management creates fees per class and follows overdue payments.
<p align="center">
<img src="docs/screenshots/admin-menu.jpg" width="36%" alt="Admin management menu" />
&nbsp;&nbsp;
<img src="docs/screenshots/admin-fees.jpg" width="36%" alt="Fee management" />
</p>

**Teacher** – today's lessons, homeroom class and attendance at a glance; teaching classes grouped by grade.
<p align="center">
<img src="docs/screenshots/teacher-home.jpg" width="36%" alt="Teacher home" />
&nbsp;&nbsp;
<img src="docs/screenshots/teacher-classes.jpg" width="36%" alt="Teaching classes" />
</p>

**Student** – a daily summary of homework and attendance, and the homework list with submission status and deadlines.
<p align="center">
<img src="docs/screenshots/student-home.jpg" width="36%" alt="Student home" />
&nbsp;&nbsp;
<img src="docs/screenshots/student-assignments.jpg" width="36%" alt="Student assignments" />
</p>

**Parent** – follow a selected child and pay that child's tuition by QR code.
<p align="center">
<img src="docs/screenshots/parent-home.jpg" width="36%" alt="Parent home" />
&nbsp;&nbsp;
<img src="docs/screenshots/parent-fees.jpg" width="36%" alt="Parent paying tuition" />
</p>

**AI assistant and events** – the AI answers from live school data; the admin can also upload regulations for it to learn.
<p align="center">
<img src="docs/screenshots/admin-ai.jpg" width="36%" alt="AI assistant on mobile" />
&nbsp;&nbsp;
<img src="docs/screenshots/admin-events.jpg" width="36%" alt="Events" />
</p>

---

## 💻 Web app

**Login and teacher dashboard** – rotating illustrations on the login page; every role gets a greeting card with the current school year, key numbers and today's lessons.
<p align="center">
<img src="docs/screenshots/web/login.png" width="49%" alt="Web login" />
<img src="docs/screenshots/web/teacher-home.png" width="49%" alt="Teacher dashboard on web" />
</p>

**Attendance and grades** – homeroom teachers mark each student present, late or absent (color coded) with a running count; subject teachers enter grades for the whole class.
<p align="center">
<img src="docs/screenshots/web/teacher-attendance.png" width="49%" alt="Attendance on web" />
<img src="docs/screenshots/web/teacher-results.png" width="49%" alt="Grade entry on web" />
</p>

**Report card and exam schedule** – average score, rating, best and weakest subject, and a grade table colored by level; exam cards highlight the next exam with a countdown.
<p align="center">
<img src="docs/screenshots/web/student-results.png" width="49%" alt="Report card on web" />
<img src="docs/screenshots/web/student-exams.png" width="49%" alt="Exam schedule on web" />
</p>

**Real-time chat and AI assistant** – messages arrive instantly through Firestore with sent / seen status, date separators and recall; the AI types its answer word by word.
<p align="center">
<img src="docs/screenshots/web/chat.png" width="49%" alt="Chat on web" />
<img src="docs/screenshots/web/student-ai.png" width="49%" alt="AI assistant on web" />
</p>

**Courses and tuition** – students browse and enrol in teachers' courses; parents see what is owed and paid for each child and pay by QR code.
<p align="center">
<img src="docs/screenshots/web/student-courses.png" width="49%" alt="Courses on web" />
<img src="docs/screenshots/web/parent-fees.png" width="49%" alt="Parent tuition on web" />
</p>

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Mobile | React Native 0.81, Expo SDK 54, Expo Router, TypeScript, NativeWind, Zustand, Axios |
| Web | React 19, Vite, TypeScript, Tailwind CSS v4, React Router 7, Zustand, Axios, Firebase JS SDK, SignalR client |
| Backend | .NET 8, ASP.NET Core Web API, Entity Framework Core, ASP.NET Identity + JWT, SignalR |
| Data | PostgreSQL (Neon) with pgvector, Firebase Firestore (real-time chat and notifications) |
| AI | Google Gemini + Microsoft Semantic Kernel (function calling, RAG) |
| Services | SePay (QR payment + webhook), Cloudinary (files and images) |
| Observability | Serilog, OpenTelemetry, Jaeger, Prometheus, Grafana, health checks |
| Security & DevOps | JWT + refresh tokens, RBAC, Cloudflare WAF, Docker, GitHub Actions CI/CD, Azure App Service |

## 🏗️ Architecture

```
Mobile app ─┐                         ┌─> PostgreSQL (Neon, pgvector)
            ├─> Cloudflare WAF ─> ASP.NET Core API ─┼─> Firebase Firestore (chat, notifications)
Web app ────┘   (rate limit, DDoS)   Controller      ├─> Gemini AI (Semantic Kernel)
                                      → Service       ├─> Cloudinary (files)
                                      → Repository    └─> SePay (QR payment, webhook)
```

The apps also listen to Firestore directly for new messages, and to SignalR for payment status.

<img width="800" alt="System architecture" src="https://github.com/user-attachments/assets/e18116d9-2913-4a67-ab4f-e4f983a985f2" />

### Folder structure

```
code/
├── be/                          # Backend
│   ├── School_Management.API/School_Management.API/
│   │   ├── Controllers/         # 30 API controllers
│   │   ├── Services/            # business logic
│   │   ├── Repositories/        # EF Core queries + AI plugins
│   │   ├── Models/Domain, DTO/  # tables and request/response models
│   │   ├── Migrations/          # EF Core migrations
│   │   └── Middlewares/         # error handling + SignalR payment hub
│   └── docker-compose*.yml      # API + monitoring stack
├── fe/                          # Mobile app (Expo)
│   ├── app/                     # screens, one folder per role
│   └── components, services, store, types/
└── web/                         # Web app (React + Vite)
    └── src/pages, components, services, lib/
```

---

## ⚙️ Run Locally

### Requirements

| Tool | Version | Needed for |
|---|---|---|
| [.NET SDK](https://dotnet.microsoft.com/download/dotnet/8.0) | 8.0 | Backend |
| [Node.js](https://nodejs.org) | 20 LTS or newer | Web and mobile |
| Git | any | Cloning |
| Android Studio emulator **or** the **Expo Go** app | Expo SDK 54 | Mobile only |
| Docker Desktop | optional | Monitoring stack |

You also need your own accounts and keys for: a PostgreSQL database (for example a free [Neon](https://neon.tech) project), Firebase, Cloudinary, Google Gemini and SePay.

### 1. Clone

```bash
git clone https://github.com/varus1910/School-Management-Mobile.git
cd School-Management-Mobile/code
```

### 2. Backend API

**2.1 Create the config file** `be/School_Management.API/School_Management.API/appsettings.Development.json`. It is ignored by Git – never commit it.

```json
{
  "ConnectionStrings": { "NeonConnectionString": "Host=...;Database=...;Username=...;Password=...;SSL Mode=Require" },
  "Jwt": { "Key": "a-long-random-secret-at-least-32-characters", "Issuer": "...", "Audience": "..." },
  "Cloudinary": { "CloudName": "...", "ApiKey": "...", "ApiSecret": "..." },
  "Firebase": { "ProjectId": "...", "Config": "<service account JSON as a string>" },
  "Gemini": { "ApiKey": "..." },
  "Sepay": { "ApiKey": "..." },
  "SolarMonitor": { "ApiUrl": "...", "ApiKey": "..." }
}
```

| Key | Where to get it |
|---|---|
| `NeonConnectionString` | Neon dashboard → *Connection string* (choose the .NET format) |
| `Jwt` | Any long random string you choose |
| `Cloudinary` | Cloudinary console → *Dashboard → API keys* |
| `Firebase` | Firebase console → *Project settings → Service accounts → Generate new private key* (paste the JSON as one string) |
| `Gemini` | [Google AI Studio](https://aistudio.google.com) → *Get API key* |
| `Sepay` | SePay dashboard → *API* |

**2.2 Run**

```bash
cd be/School_Management.API
dotnet run --project School_Management.API
```

- The API starts at `http://localhost:5196` and **applies database migrations automatically**.
- Check it works: open `http://localhost:5196/health` (should say *Healthy*) and `http://localhost:5196/swagger`.
- Phone on the same Wi-Fi: add `--urls http://0.0.0.0:5196` so other devices can reach it.

### 3. Web app

```bash
cd web
cp .env.example .env.local     # then fill in the values
npm install
npm run dev
```

`.env.local`:

```bash
VITE_API_URL=http://localhost:5196/api   # leave empty to use this default

# Same values as the mobile app's EXPO_PUBLIC_FIREBASE_* (needed for real-time chat)
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Open `http://localhost:5173`. Build for production with `npm run build` (output in `web/dist`).

### 4. Mobile app

Create `fe/.env.local`:

```bash
# Pick the line that matches your setup
API_URL=http://10.0.2.2:5196/api          # Android emulator (10.0.2.2 = your computer)
# API_URL=http://<your-LAN-IP>:5196/api   # real phone on the same Wi-Fi
# API_URL=https://student-management-api-bbfdh3f8agg0gehg.indonesiacentral-01.azurewebsites.net/api   # deployed API on Azure

EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

The Firebase values come from Firebase console → *Project settings → Your apps → Web app config*.

```bash
cd fe
npm install
npx expo start
```

Press `a` to open the Android emulator, or scan the QR code with Expo Go. After changing `.env.local`, restart with `npx expo start -c` to clear the cache.

### 5. Monitoring (optional, needs Docker)

```bash
cd be
docker compose up -d jaeger prometheus grafana otel-collector
```

Grafana `http://localhost:3005` · Prometheus `http://localhost:9090` · Jaeger `http://localhost:16686`

### 6. Payment webhook (optional)

SePay must reach your API from the internet. For local testing, open a tunnel and set the tunnel URL as the webhook in SePay:

```bash
cloudflared tunnel --url http://localhost:5196
```

### Accounts

There is no self sign-up: an **admin creates every account** (Admin → Users) and links parents to their children (Admin → Parents).

### Troubleshooting

| Problem | Fix |
|---|---|
| First request times out | A free Neon database sleeps when idle and needs a few seconds to wake up; retry. |
| `dotnet build` error MSB3027 "file is locked" | An API instance is still running; stop it before building again. |
| Phone or emulator cannot reach the API | Use `10.0.2.2` on the emulator, your LAN IP on a phone, and run the API with `--urls http://0.0.0.0:5196`. |
| Expo Go says the project is incompatible | Install the Expo Go version for SDK 54. |
| Chat does not update instantly | Check the Firebase values in `.env.local`; without them the apps fall back to refreshing every few seconds. |
| Push notification warning in Expo Go | Expo Go on Android does not support push notifications (SDK 53+); dismiss it or use a development build. |

## 👥 Team
- Le Anh Tuan – Backend Developer
- Nguyen Xuan Nhat Minh – Frontend Developer
