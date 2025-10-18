# Telemed Consult Messages — Backend Coding Challenge

**Simple, clear, and ready-to-run Node.js/Express backend** that stores and retrieves messages exchanged during telemedicine consultations.  
This README documents everything you need: setup, API usage, data model, architecture decisions, sample data, and a production-readiness checklist.


## Project summary

A Node.js + Express service that:

- Stores messages for telemedicine consultations in a single JSON file (`db.json`) — easy to seed & inspect.
- Exposes two main features:
  - `POST /consultations/:consultationId/messages` — add a message
  - `GET  /consultations/:consultationId/messages` — retrieve messages (chronological; optional `?role=doctor|patient` filter)
- Returns JSON, uses clear HTTP status codes, and includes basic validation and error responses.

This is intentionally simple, prioritizing clarity and easy setup for a coding challenge.

---

## Quick start (run in 5 minutes)

Assumes Node.js is installed.

```bash
# 1. Install dependencies
npm install

# 2. Start the server
node index.js

# 3. Test the endpoints
curl http://localhost:3000/
curl http://localhost:3000/consultations
curl http://localhost:3000/consultations/C1/messages
```
## Project Structure

telemedicine-backend/
├─ package.json
├─ index.js
├─ db.json
└─ README.md

## Seed data (db.json)
The project includes db.json which I have generated using AI.
It contains two consultations and 14 messages (realistic timestamps ~5–10 minutes apart).

## 🧩 Data Model — Explanation & Reasoning

The Telemed backend follows a **relational-style data model** with two main entities:  
**Consultations** and **Messages**.  
Each consultation represents a conversation between a doctor and a patient, and each message belongs to exactly one consultation.  
This structure ensures a clean one-to-many relationship and makes filtering, retrieval, and analysis straightforward.

---

##  Entities

###  Consultations

| Field       | Type   | Description                      |
| ------------ | ------ | -------------------------------- |
| `id`         | string | Unique consultation ID           |
| `patientId`  | string | ID of the patient                |
| `doctorId`   | string | ID of the doctor                 |
| `title`      | string | Short description of the session |

---

###  Messages

| Field            | Type   | Description                                    |
| ---------------- | ------ | ---------------------------------------------- |
| `id`             | string | Unique message ID                              |
| `consultationId` | string | Foreign key referencing `consultations.id`     |
| `author`         | string | Sender’s user ID                               |
| `role`           | string | `"patient"` or `"doctor"`                      |
| `content`        | string | Message text content                           |
| `timestamp`      | string | ISO 8601 timestamp (e.g., `2025-10-18T12:00Z`) |

---

- **One consultation** can have **many messages**.  
- Each message is tied to a **specific consultation** through `consultationId`.  
- The `role` field helps distinguish between doctor and patient messages for filtering.

