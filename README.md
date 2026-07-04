# Global AI Wealth & Trading Intelligence Platform

A premium, unified system for brokerage portfolio syncing, multi-market stock tracking, AI-driven sentiment analysis, and automated trading via SnapTrade.

## 🚀 Getting Started

### Prerequisites
- Docker & Docker Compose
- Node.js (v18+)
- Python 3.10+

### 1. Start Infrastructure
```bash
docker-compose up -d
```
This starts TimescaleDB, Redis, and Kafka.

### 2. Start Backend
```bash
cd backend
pip install -r requirements.txt
# Copy .env.example to .env and add your keys
uvicorn app.main:app --reload
```

### 3. Start Frontend
```bash
cd frontend
npm install
npm run dev
```

## 🛠 Features
- **Portfolio Management**: Real-time sync via SnapTrade (US, CA, IN markets).
- **AI Intelligence**: Explainable insights into portfolio movements and market sentiment.
- **Rule Engine**: Automate trading based on technical and sentiment signals.
- **Risk Control**: Integrated stop-loss and exposure limits.

## 🏗 Architecture
- **Frontend**: React, Tailwind CSS, Framer Motion, Recharts.
- **Backend**: FastAPI, SQLModel (PostgreSQL/TimescaleDB).
- **Intelligence**: Integrated LLM for sentiment and advisory.
- **Brokerage**: SnapTrade API.
