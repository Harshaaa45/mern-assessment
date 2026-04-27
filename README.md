# MERN Full-Stack Assessment — Course Compass

## Tech Stack
- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, React Context API
- **Backend**: Node.js, Express, MongoDB, Redis, JWT
- **DevOps**: Docker, Docker Compose, GitHub Actions

---

## Setup & Run Locally

### Prerequisites
- Node.js v18+
- MongoDB running on localhost:27017
- Redis running on localhost:6379

### Backend
```bash
cd backend
npm install
node server.js
```
Runs on http://localhost:8000

### Frontend
```bash
cd sampleuniproject-waygood-sampleuniproject
npm install
npm run dev
```
Runs on http://localhost:3000

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/signup | No | Admin signup |
| POST | /api/auth/login | No | Admin login, returns JWT |
| GET | /api/auth/profile | Bearer JWT | Get admin profile |
| POST | /api/courses/upload | Bearer JWT | Upload courses CSV |
| GET | /api/courses | Bearer JWT | Get all courses (Redis cached) |
| GET | /api/courses/search | Bearer JWT | Search courses |
| POST | /api/recommendations | Bearer JWT | Get AI course recommendations |

---

## Docker

### Build and run with Docker Compose
```bash
docker-compose up --build
```

### Build backend image only
```bash
docker build -t mern-backend ./backend
docker run -p 8000:8000 mern-backend
```

---

## State Management

**Choice: React Context API**

Chosen over Redux/Zustand because:
- No extra dependencies needed
- Auth state is simple (token in/out)
- Avoids over-engineering for this scope
- Easy to extend if needed

---

## Client-Side Caching

Courses are cached in `localStorage` with a 5-minute TTL:
- Faster subsequent page loads
- Reduces API calls to backend
- Cache is invalidated immediately after CSV upload
- Graceful fallback to API if cache is stale or missing

---

## CI/CD Pipeline (GitHub Actions)

Stages: **Code Push → Install → Test → Docker Build → Deploy**

Tools:
- GitHub Actions for automation
- Docker for containerization
- Can extend to push to Docker Hub / deploy via SSH

---

## Linux Hosting (PM2 + Nginx)

```bash
# Install PM2
npm install -g pm2

# Start backend
pm2 start backend/server.js --name mern-backend
pm2 save
pm2 startup

# Nginx reverse proxy config
# /etc/nginx/sites-available/mern
server {
    listen 80;
    server_name yourdomain.com;

    location /api {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }

    location / {
        proxy_pass http://localhost:3000;
    }
}
```

**Multiple projects on same server**: Use different ports per project, separate Nginx `server` blocks per domain/subdomain, PM2 ecosystem file for process management.

---

## Apache Kafka — Where It Would Be Used

**1. CSV Upload Processing**
When an admin uploads a large CSV, instead of parsing it synchronously in the request, publish a `course.upload` event to a Kafka topic. A separate consumer service processes and stores records async. This prevents request timeouts on large files and decouples upload from processing.

**2. Search & Recommendation Logging**
Every search query and recommendation request publishes an event to a `user.activity` Kafka topic. A consumer aggregates this data for analytics, trending courses, and improving AI recommendations over time — without slowing down the main API.

---

## Environment Variables
PORT=8000
MONGO_URI=mongodb://localhost:27017/mern-assessment
JWT_SECRET=your_secret_key
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
GEMINI_API_KEY=your_gemini_api_key
