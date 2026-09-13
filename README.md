# CertiFlow AI

**AI-Powered Certificate Generation & Distribution Platform**

> Create, personalize, and distribute bulk professional certificates in seconds with Generative AI, Puppeteer rendering, Cloudinary asset storage, and automated email delivery.

**Built by Suhana Pendhari**

---

## Overview

**CertiFlow AI** is a full-stack, enterprise-ready web platform designed to streamline and automate the end-to-end certification lifecycle for educational institutions, bootcamps, workshops, hackathons, and corporate training programs. 

Instead of manually designing, naming, and emailing certificates one by one, CertiFlow AI leverages modern Generative AI to generate design parameters, Puppeteer for pixel-perfect PDF rendering, Cloudinary for secure cloud asset hosting, and Nodemailer for personalized bulk email delivery with custom AI-written messages.

---

## Key Features

### 🎨 Intelligent Certificate Studio
- **Curated Templates**: Choose from a variety of handcrafted certificate themes (Modern Navy, Elegant Gold, Minimalist Charcoal, Vibrant Emerald, Classic Royal, and more).
- **Live Real-time Preview**: Immediate visual feedback of typography, layout, signature placements, issuer credentials, and accent colors.
- **AI Design Assistant**: Powered by Google Gemini (and optional Mistral AI) to automatically generate certificate titles, descriptions, issuer designations, and harmonious color palettes from simple natural language prompts.
- **Customizable Attributes**: Full control over recipient formatting, event titles, completion dates, issuer designations, signatures, and custom styling.

### 📊 Bulk Ingestion & Validation
- **Multi-Format Ingestion**: Upload student rosters via `.csv`, `.xlsx`, or `.xls` spreadsheets.
- **Smart Column Detection**: Automatic mapping for variations of name and email headers (`student name`, `full name`, `email id`, `mail`, etc.).
- **Data Validation & Sanitization**: Instant duplicate filtering, email format verification, and invalid record detection with granular error reporting.

### ⚡ Automated PDF Rendering & Cloud Hosting
- **High-Fidelity PDF Generation**: Rendered via headless Chromium (Puppeteer) with exact print dimensions, vector typography, and full color accuracy.
- **Cloudinary Cloud Storage**: Generated certificate PDFs are uploaded to Cloudinary in structured, isolated folders (`certiflow-ai/{userId}/{batchId}/...`) with CDN delivery.
- **Resilient Hybrid Fallback**: Built-in fallback to local server disk storage ensuring zero-downtime certificate generation even under restricted network or API environments.
- **Batch Tracking**: Unique batch UUIDs for every generation cycle to track progress and maintain audit trails.

### ✉️ Intelligent Email Distribution
- **Automated SMTP Dispatch**: Send personalized certificate PDFs as attachments directly to recipient inboxes via Nodemailer.
- **AI-Crafted Email Copy**: Dynamic AI generation of congratulatory email bodies tailored to specific courses, achievements, and organizations.
- **Batch Monitoring & Failure Recovery**: Real-time delivery progress counters with one-click **Retry Failed** mechanisms.

### 🔒 Security & Management
- **Secure Authentication**: User registration and login protected by JSON Web Tokens (JWT) and `bcryptjs` password hashing.
- **Design Repository**: Save, edit, duplicate, and delete certificate designs stored in MongoDB.
- **Dashboard Analytics**: Real-time metrics tracking total designs created, certificates generated, and successful email dispatches.

---

## Tech Stack

| Domain | Technology | Purpose |
|---|---|---|
| **Frontend Framework** | React 18, Vite | High-performance Single Page Application (SPA) |
| **Styling & UI** | Tailwind CSS, Framer Motion | Modern UI, responsive layouts, glassmorphism, and micro-animations |
| **Icons** | Lucide React | Clean, modern UI icon system |
| **Backend Runtime** | Node.js, Express.js (ES Modules) | RESTful API server, routing, and controller architecture |
| **Database & ODM** | MongoDB, Mongoose | Schema-driven persistence for users, certificate designs, and generated batches |
| **Cloud Storage** | Cloudinary | Cloud hosting, CDN delivery, and asset management for certificate PDFs |
| **Generative AI** | Google Gemini API (`gemini-2.5-flash`), Mistral AI | Intelligent certificate metadata drafting and personalized email copy generation |
| **PDF Rendering Engine** | Puppeteer (Headless Chromium) | Pixel-perfect HTML-to-PDF rendering with print CSS and background graphics |
| **Email Delivery** | Nodemailer | Transactional email delivery with PDF attachments via SMTP |
| **Spreadsheet Parsing** | `xlsx`, `csv-parser` | Extraction and validation of tabular student roster files |
| **Authentication** | JWT (`jsonwebtoken`), `bcryptjs` | Stateless session management and secure credential hashing |

---

## System Architecture & Workflow

```
 ┌────────────────────────────────────────────────────────┐
 │                      User / Admin                      │
 └──────────────────────────┬─────────────────────────────┘
                            │
               1. Prompt AI or Design Custom
                            │
                            ▼
 ┌────────────────────────────────────────────────────────┐
 │                  Frontend (React + Vite)               │
 │  - Certificate Canvas Preview                          │
 │  - File Uploader (CSV / Excel)                         │
 │  - Distribution & Progress Dashboard                   │
 └──────────────────────────┬─────────────────────────────┘
                            │ REST API (Bearer JWT)
                            ▼
 ┌────────────────────────────────────────────────────────┐
 │                 Backend (Express.js)                   │
 │                                                        │
 │  ┌─────────────────┐ ┌──────────────────────────────┐  │
 │  │ Gemini AI Engine│ │ Puppeteer PDF Generator      │  │
 │  └────────┬────────┘ └──────────────┬───────────────┘  │
 │           │                         │                  │
 │           ▼                         ▼                  │
 │  ┌─────────────────┐ ┌──────────────────────────────┐  │
 │  │ MongoDB Database│ │ Cloudinary / Local Storage   │  │
 │  │ (Users & Batches│ │ (Hosted PDF Certificates)    │  │
 │  └─────────────────┘ └──────────────┬───────────────┘  │
 │                                     │                  │
 │                                     ▼                  │
 │                      ┌──────────────────────────────┐  │
 │                      │ Nodemailer SMTP Dispatcher   │  │
 │                      └──────────────┬───────────────┘  │
 └─────────────────────────────────────┼──────────────────┘
                                       │
                                       ▼
 ┌────────────────────────────────────────────────────────┐
 │             Students / Recipients Inboxes              │
 └────────────────────────────────────────────────────────┘
```

---

## Core API Endpoints

### Authentication
- `POST /api/auth/register` — Register a new account
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Retrieve current authenticated user profile

### Certificate Designs
- `POST /api/certificates` — Save a new certificate design
- `GET /api/certificates` — Retrieve all saved designs for the authenticated user
- `GET /api/certificates/:id` — Fetch specific certificate design
- `PUT /api/certificates/:id` — Update existing certificate design
- `DELETE /api/certificates/:id` — Delete certificate design
- `GET /api/certificates/stats` — Dashboard statistics (designs, generated, sent)

### AI Assistant
- `POST /api/ai/generate-design` — Generate certificate structure and design metadata from prompt

### Student Ingestion & Processing
- `POST /api/students/upload` — Parse and validate CSV/Excel roster

### Generation & Cloud Storage
- `POST /api/generate` — Generate batch certificates, render PDFs, and upload to Cloudinary
- `POST /api/generate/single` — Generate an individual certificate PDF with Cloudinary upload
- `GET /api/generated-certificates` — Retrieve generated certificates list and statuses

### Distribution
- `POST /api/email/send` — Send individual certificate email with PDF attachment
- `POST /api/email/send-all` — Dispatch batch emails with optional AI-generated copy
- `POST /api/email/retry` — Retry failed email deliveries

---

## Deployment Architecture

CertiFlow AI is architected for decoupled, scalable cloud deployment:

- **Frontend**: Optimized for hosting on **Vercel** with global edge CDN, automatic SPA rewrites (`vercel.json`), and environment variable management.
- **Backend**: Containerized Node.js service ready for deployment on **Render** (Web Service) with headless Chrome support and configurable CORS.
- **Database**: **MongoDB Atlas** managed cloud cluster.
- **Asset Storage**: **Cloudinary** media storage with authenticated upload streams and CDN URLs.

---

## License

MIT License — Developed by Suhana Pendhari.
