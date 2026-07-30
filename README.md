# Life_assist
# 🚀 LifeAssist AI

LifeAssist AI is an AI-powered personal productivity platform that helps users manage studying, fitness, nutrition, planning, journaling, and AI coaching from one dashboard.

## ✨ Features

- 🔐 User Authentication (Login & Signup)
- 📚 Study Hub
- 💪 Fitness Tracker
- 🥗 Nutrition Planner
- 📅 Planner
- 📖 Journal
- 🤖 AI Coach
- 📊 Dashboard
- 🐳 Docker Support

## 🛠 Tech Stack

### Frontend
- HTML
- CSS
- JavaScript

### Backend
- FastAPI
- Python
- SQLAlchemy
- SQLite

### DevOps
- Docker
- Docker Compose
- Git & GitHub

---

## 📂 Project Structure

```
LifeAssist-AI/
│
├── backend/
├── frontend/
├── docker-compose.yml
├── README.md
└── .gitignore
```

---

## 🚀 Run Without Docker

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend

Open the frontend using a local server (Live Server or Python HTTP server).

---

## 🐳 Run With Docker

```bash
docker compose up --build
```

Frontend:
http://localhost:5500

Backend:
http://localhost:8000

Swagger Docs:
http://localhost:8000/docs

---

## 📌 Future Improvements

- PostgreSQL
- JWT Refresh Tokens
- AI Memory
- Voice Assistant
- Notifications
- Cloud Deployment
- CI/CD Pipeline

---

## 👨‍💻 Author

**Tanishq Baghel**

