# 🌐 Social Media Microservices App

A modern, scalable **Node.js microservices**-based social media application built with **Express.js**, **Docker**, **Redis**, **RabbitMQ**, and **GitHub Actions**.

This architecture promotes modularity, scalability, and independent deployment of services — ideal for production-grade systems.

---

## 📚 Table of Contents

- [Tech Stack](#-tech-stack)
- [Microservices Overview](#-microservices-overview)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Docker Setup](#-docker-setup)
- [CI/CD with GitHub Actions](#-cicd-with-github-actions)
- [Deployment](#-deployment)
- [API Routes (Coming Soon)](#-api-routes-coming-soon)
- [Contributing](#-contributing)
- [License](#-license)
- [Author](#-author)

---

## 🔧 Tech Stack

| Category      | Technology       |
|---------------|------------------|
| Runtime       | Node.js          |
| Framework     | Express.js       |
| Caching       | Redis            |
| Messaging     | RabbitMQ         |
| Containerization | Docker + Compose |
| CI/CD         | GitHub Actions   |
| Deployment    | VPS Hosting      |
| Auth          | JWT (JSON Web Tokens) |
| File Storage  | Local / S3 (optional) |

---

## 🧩 Microservices Overview

| Service           | Description                                                                 |
|------------------|-----------------------------------------------------------------------------|
| **API Gateway**   | Central router for all services. Handles auth, routing, and request forwarding. |
| **Identity Service** | User registration, login, JWT handling, and authentication middleware. |
| **Post Service**     | Create, edit, delete, and fetch user posts. |
| **Search Service**   | Post search functionality (optionally backed by ElasticSearch). |
| **Media Service**    | Handles image and video uploads; returns media URLs. |

---

## 📁 Project Structure

```bash
social-media-microservices/
├── api-gateway/
├── identity-service/
├── post-service/
├── search-service/
├── media-service/
├── docker-compose.yml
└── README.md
