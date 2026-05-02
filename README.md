# 🚀 Live Tracker System

A real-time location tracking system built with a modern full-stack architecture.
This project demonstrates scalable event-driven design using WebSockets and Kafka, along with a custom authentication system powered by Google OAuth.

---

## 📌 Overview

The Live Tracker allows multiple users to share and receive real-time location updates.
It is designed to explore **distributed systems concepts**, especially how Kafka integrates with real-time communication layers like WebSockets.

---

## ⚙️ Tech Stack

### 🧩 Backend

* **Node.js + Express**
* **Socket.IO** (real-time location streaming)
* **Kafka** (event streaming & message brokering)
* **Prisma ORM**
* **NeonDB (PostgreSQL)**

### 🌐 Frontend

- **HTML, CSS, JavaScript**
- **Socket.IO Client**
- **Google OAuth (Custom Auth Flow)**

### 🐳 DevOps

* **Docker**
* **pnpm**

---

## 🏗️ Architecture

This project follows an **event-driven architecture**:

1. User sends location → via WebSocket
2. Server publishes event → Kafka topic
3. Kafka distributes event → consumers
4. Consumers process → broadcast via WebSocket
5. Clients receive → update UI in real-time

---

## 🔄 Data Flow Diagram

👉 Figma Flow (System Design & Event Flow):
** https://www.figma.com/board/4aSQApx3YqtojD0JP6Joel/Live-Location-App-Flow?node-id=0-1&p=f&t=45Bx1bxeM0z0dxVB-0 **

This diagram explains:

* Kafka producer/consumer flow
* WebSocket event lifecycle
* Authentication flow
* Real-time updates across clients

---

## 🔐 Authentication

Custom authentication system using **Google OAuth 2.0**

* User logs in via Google
* Backend verifies OAuth token
* Custom session / JWT issued
* Authenticated user connects to WebSocket

---

## 📦 Features

* 📍 Real-time user location tracking
* 🔄 Multi-user updates via WebSockets
* ⚡ Kafka-based event streaming
* 🔐 Secure authentication with Google OAuth
* 🧠 Scalable architecture (decoupled services)
* 🗺️ Map-based visualization (frontend)

---

## 🚀 Getting Started

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/sahilthakurr24/live-tracker.git
cd live-tracker
```

---

### 2️⃣ Install Dependencies

```bash
pnpm install
```

---

### 3️⃣ Setup Environment Variables

Create a `.env` file:

```env
DATABASE_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
JWT_SECRET=
KAFKA_BROKER=
```

---

### 4️⃣ Run Services (Docker Recommended)

```bash
docker-compose up --build
```

---

### 5️⃣ Run Development Server

```bash
pnpm dev
```

---

## 🧠 Learning Goals

This project was built to deeply understand:

* How Kafka works in real-world systems
* Event-driven architecture vs request-response
* Scaling WebSocket servers
* Authentication flows (OAuth + JWT)
* Database abstraction using Prisma

---

## 📁 Project Structure

```
/server
  /kafka
  /sockets
  /auth
  /routes

/client
  /components
  /hooks
  /pages

/prisma
  schema.prisma
```

---

## ⚠️ Notes

* Kafka is used primarily for **learning and architectural understanding**
* This setup can be extended into **microservices architecture**
* Ensure Kafka and Zookeeper are running before starting the server

---

## 🛠️ Future Improvements

* Redis for horizontal scaling of WebSockets
* Geo-based optimizations
* Message persistence and replay
* Kubernetes deployment
* Rate limiting & security enhancements
  
---

## 👨‍💻 Author

Sahil Thakur

---

> Built to explore real-time systems, distributed architecture, and scalable backend design.
