# 🎓 ENT – Espace Numérique de Travail

### A Full-Stack Academic Management and Digital Learning Platform

![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5.3-3178C6?logo=typescript)
![Python](https://img.shields.io/badge/Python-FastAPI-009688?logo=fastapi)
![Cassandra](https://img.shields.io/badge/Database-Apache%20Cassandra-1287B1?logo=apachecassandra)
![Keycloak](https://img.shields.io/badge/Auth-Keycloak-4D4D4D?logo=keycloak)
![MinIO](https://img.shields.io/badge/Storage-MinIO-C72C48?logo=minio)
![Ollama](https://img.shields.io/badge/AI-Ollama-000000?logo=ollama)

---

##  Table of Contents

- [Overview](#-overview)
- [Project Objectives](#-project-objectives)
- [Main Features](#-main-features)
- [User Roles](#-user-roles)
- [Technology Stack](#-technology-stack)
- [System Architecture](#-system-architecture)
- [Project Structure](#-project-structure)
- [Frontend Application](#-frontend-application)
- [Backend Services](#-backend-services)
- [Database and Infrastructure](#-database-and-infrastructure)
- [Application Ports](#-application-ports)
- [Installation and Configuration](#-installation-and-configuration)
- [Running the Application](#-running-the-application)
- [API Documentation](#-api-documentation)
- [Authentication and Authorization](#-authentication-and-authorization)
- [AI Chatbot Integration](#-ai-chatbot-integration)
- [Security Considerations](#-security-considerations)
- [Troubleshooting](#-troubleshooting)
- [Future Improvements](#-future-improvements)
- [Author](#-author)

---

##  Overview

**ENT (Espace Numérique de Travail)** is a web-based academic management and digital learning platform developed to centralize educational activities within a single application.

The platform provides an environment where students, teachers, and administrators can access academic resources, manage educational information, communicate, and interact with an integrated AI assistant.

The application follows a multi-service architecture, combining a React and TypeScript frontend with several independent Python FastAPI backend services.

It integrates dedicated technologies for authentication, database management, document storage, and local AI inference.

The project was developed as part of my Bachelor's degree in **Big Data & Artificial Intelligence**.

##  Project Objectives

The main objectives of this project are:

- Centralize academic resources and educational services.
- Provide a unified interface for students, teachers, and administrators.
- Implement authentication and role-based access.
- Facilitate the management and sharing of course documents.
- Organize academic information such as departments, programs, and modules.
- Integrate an AI-powered chatbot to assist users.
- Explore the integration of distributed backend services and modern infrastructure technologies.

---

##  Main Features

### 1. Authentication and User Management

The platform integrates Keycloak to handle user authentication and identity management.

Features include:

- User login using username and password.
- Authentication through the Keycloak authentication server.
- JWT access token generation and validation.
- User role identification.
- Protected backend endpoints.
- Role-based navigation and access control.

### 2. Student Registration

The registration module allows students to verify their academic identity using information such as:

- First name.
- Last name.
- CNE.
- Date of birth.

The registration service queries the Cassandra database to verify whether the student exists in the academic records.

When a matching record is found, the service returns the associated account information.

### 3. Course Management

The course management module provides functionality for managing academic documents.

Implemented operations include:

- Uploading course documents.
- Listing available documents.
- Downloading files.
- Updating document information.
- Updating document content.
- Deleting documents.
- Retrieving modules associated with a teacher.

The application uses MinIO for object storage and Cassandra for associated document metadata.

### 4. Administrative Dashboard

The administrative interface provides academic and user management functionalities.

Implemented features include:

- Listing registered users.
- Creating new users.
- Updating user information.
- Deleting users.
- Retrieving departments.
- Retrieving academic programs (filières).
- Retrieving modules.
- Associating users with academic roles.

The administration service communicates with both Keycloak and Cassandra.

### 5. AI-Powered Chatbot

An AI assistant is integrated into the platform through a dedicated FastAPI service.

The chatbot communicates with a locally hosted language model using Ollama.

Features include:

- Sending messages to the AI assistant.
- Processing conversational prompts.
- Generating AI responses.
- Streaming generated responses to the frontend.
- Checking Ollama availability and model status.
- Configurable model selection and timeout.

The current configuration uses the TinyLlama model.

### 6. Messaging Interface

The frontend provides a messaging interface with:

- A messaging center.
- A conversation page.
- An interactive chat window.
- A floating messaging widget.

The chatbot interaction is connected to the AI backend.

---

##  User Roles

The application defines three main roles:

| Role | Description |
|---|---|
| Student | Accesses the student-oriented dashboard and academic services. |
| Teacher | Accesses the teacher-oriented dashboard and course-related services. |
| Administrator | Manages users and academic information. |

The application uses role information returned by the authentication backend to determine the user's role.

---

##  Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 18 | Component-based user interface |
| TypeScript | Static typing and maintainable frontend code |
| Vite | Development server and build tool |
| Tailwind CSS | Utility-first styling |
| shadcn/ui | Reusable UI components |
| Radix UI | Accessible interface primitives |
| React Router | Application routing and navigation |
| Axios / Fetch API | HTTP communication |
| TanStack React Query | Server-state management |
| React Hook Form | Form management |
| Zod | Data validation |
| Lucide React | Icons |
| Framer Motion | UI animations |

### Backend

| Technology | Purpose |
|---|---|
| Python | Backend programming language |
| FastAPI | REST API development |
| Uvicorn | ASGI application server |
| Pydantic | Request data validation |
| HTTPX | HTTP communication with external services |
| PyJWT | JWT handling |
| python-jose | JWT-related dependency |
| Cassandra Driver | Cassandra database connectivity |
| Python Keycloak | Keycloak administration |
| Boto3 | MinIO/S3-compatible storage communication |

### Infrastructure and AI

| Technology | Purpose |
|---|---|
| Apache Cassandra | Distributed NoSQL database |
| Keycloak | Identity and access management |
| MinIO | Object storage |
| Ollama | Local LLM execution |
| TinyLlama | Language model used by the chatbot |

---

##  System Architecture

The application is organized into a frontend, multiple backend services, and supporting infrastructure components.

```text
                       USERS
                         |
                         |
                +------------------+
                |   React Frontend |
                |  TypeScript/Vite |
                +------------------+
                         |
            +------------+-------------+
            |            |             |
            v            v             v
      Authentication  Course       Administration
          API         Management       API
         :8000          :8001          :8003
            |            |             |
            v            |             |
        Keycloak         |             |
         :8080           |             |
                         |             |
                    +----+-------------+
                    |
                    v
              Apache Cassandra
                    |
                    |
                MinIO Storage
                  :9000

            +----------------------+
            |   Registration API   |
            |        :8002         |
            +----------------------+
                    |
                    v
              Cassandra

            +----------------------+
            |    Chatbot API       |
            |       :8004          |
            +----------------------+
                    |
                    v
                 Ollama
                 :11434
                    |
                    v
                TinyLlama
```

### Communication Flow

1. Users access the platform through the React frontend.
2. The frontend communicates with the appropriate FastAPI service through HTTP requests.
3. The authentication service communicates with Keycloak to authenticate users and validate JWT tokens.
4. The registration and administration services interact with Cassandra to retrieve and manage academic data.
5. The course management service coordinates file operations between Cassandra and MinIO.
6. The chatbot service forwards user prompts to Ollama and streams generated responses back to the frontend.

---

##  Project Structure

```text
ENT-Project/
│
├── backend/
│   │
│   ├── test.py
│   │   └── Authentication and login API
│   │
│   ├── regiter.py
│   │   └── Student registration API
│   │
│   ├── admin_backend.py
│   │   └── Administration API
│   │
│   ├── chat.py
│   │   └── AI chatbot API
│   │
│   ├── chatbot.py
│   │   └── Alternative chatbot implementation
│   │
│   └── requirements.txt
│
├── Minio-backend/
│   │
│   └── main.py
│       └── Course and document management API
│
├── src/
│   │
│   ├── assets/
│   │   └── ests-logo.png
│   │
│   ├── components/
│   │   ├── dashboard/
│   │   ├── layouts/
│   │   ├── messaging/
│   │   ├── navigation/
│   │   └── ui/
│   │
│   ├── context/
│   │   └── AuthContext.tsx
│   │
│   ├── hooks/
│   │
│   ├── lib/
│   │
│   ├── pages/
│   │   ├── AdminPage.tsx
│   │   ├── CoursPage.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Index.tsx
│   │   ├── LoginPage.tsx
│   │   ├── MessagerieConversation.tsx
│   │   ├── MessageriePageButton.tsx
│   │   ├── MonEspace.tsx
│   │   ├── NotFound.tsx
│   │   ├── ProtectedRoute.tsx
│   │   └── RegistrationPage.tsx
│   │
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   └── main.tsx
│
├── public/
│
├── package.json
├── package-lock.json
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── eslint.config.js
├── postcss.config.js
├── components.json
├── .gitignore
└── README.md
```

---

##  Frontend Application

The frontend is developed using React and TypeScript.

It provides the main interface through which users interact with the different platform services.

### Main Pages

| Page | Route | Description |
|---|---|---|
| Dashboard | `/` | Main application dashboard |
| Login | `/login` | User authentication |
| Registration | `/register` | Student registration and verification |
| Courses | `/cours` | Online course and document interface |
| Administration | `/admin` | Administrative management |
| Messaging | `/messagerie` | Messaging center |
| Conversation | `/messagerie/conversation` | Interactive conversation interface |
| User Space | `/mon-espace` | User profile and account information |
| Student Dashboard | `/StudentDashboard` | Protected student route |
| Teacher Dashboard | `/TeacherDashboard` | Protected teacher route |
| Admin Dashboard | `/AdminDashboard` | Protected administrator route |

### Authentication Context

The application uses React Context to manage authentication state.

The `AuthContext.tsx` component manages:

- Current authenticated user.
- User role.
- JWT access token.
- Login operation.
- Logout operation.
- Authentication status.
- Authorization header generation.

The authentication information is stored in browser local storage.

### UI Components

The frontend includes reusable components for:

- Dashboard cards.
- Navigation.
- Layout management.
- Messaging.
- Notifications.
- Forms and dialogs.
- Tables and interface elements.

---

##  Backend Services

The backend is divided into five FastAPI applications.

Each application runs independently and exposes its own API endpoints.

### 1. Authentication Service

**File:** `backend/test.py`

**Port:** `8000`

**Responsibilities:**

- Authenticate users through Keycloak.
- Retrieve access and refresh tokens.
- Validate JWT signatures using Keycloak public keys.
- Extract user information and realm roles.
- Determine the user's application role.
- Protect administrative resources.

**Main endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/login` | Authenticate a user |
| GET | `/api/protected` | Verify authenticated administrator access |

### 2. Course Management Service

**File:** `Minio-backend/main.py`

**Port:** `8001`

**Responsibilities:**

- Upload course documents.
- Store documents in MinIO.
- Store associated metadata in Cassandra.
- Retrieve available documents.
- Download documents.
- Update document metadata and content.
- Delete documents.
- Retrieve teacher-associated modules.

**Main endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/upload` | Upload a document |
| GET | `/api/files` | Retrieve available files |
| GET | `/api/download/{file_id}` | Download a document |
| PUT | `/api/files/{file_id}` | Update file information |
| DELETE | `/api/files/{file_id}` | Delete a document |
| GET | `/api/teacher-modules` | Retrieve teacher modules |
| PUT | `/api/files/{file_id}/content` | Update document content |

### 3. Student Registration Service

**File:** `backend/regiter.py`

**Port:** `8002`

**Responsibilities:**

- Receive student registration information.
- Validate the submitted data.
- Connect to Cassandra.
- Verify the student's academic identity.
- Return the associated account information when a matching record exists.

**Main endpoint:**

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/register` | Verify student registration information |

**Expected request fields:**

```json
{
  "first_name": "Student",
  "last_name": "Example",
  "cne": "CNE_NUMBER",
  "birth_date": "2002-01-15"
}
```

### 4. Administration Service

**File:** `backend/admin_backend.py`

**Port:** `8003`

**Responsibilities:**

- Manage academic departments.
- Retrieve academic programs.
- Retrieve modules.
- Create users.
- Retrieve users.
- Update user information.
- Delete users.
- Integrate with Keycloak for user and role management.
- Interact with Cassandra for academic data.

**Main endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/departments` | Retrieve departments |
| GET | `/admin/filieres/{department_id}` | Retrieve programs |
| GET | `/admin/modules/{filiere_id}` | Retrieve modules |
| GET | `/admin/users` | Retrieve all users |
| POST | `/admin/users` | Create a user |
| GET | `/admin/users/{user_id}` | Retrieve a specific user |
| PUT | `/admin/users/{user_id}` | Update a user |
| DELETE | `/admin/users/{user_id}` | Delete a user |
| GET | `/health` | Health check |

The administration endpoints use HTTP Basic authentication for administrator verification.

### 5. AI Chatbot Service

**File:** `backend/chat.py`

**Port:** `8004`

**Responsibilities:**

- Receive conversational messages.
- Check Ollama availability.
- Verify model availability.
- Construct prompts.
- Generate responses using TinyLlama.
- Stream generated responses to the frontend.

**Main endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/chat-stream` | Generate a streamed AI response |
| GET | `/health` | Check AI service and model availability |

**Expected request format:**

```json
{
  "messages": [
    {
      "role": "user",
      "content": "Hello, can you help me?"
    }
  ]
}
```

---

##  Database and Infrastructure

### Apache Cassandra

Cassandra is used as the main NoSQL database.

The backend services connect to a Cassandra keyspace named:

```text
my_keyspace
```

The database is used for academic information, student records, user-related data, and course metadata.

The original source code expects Cassandra to be accessible at:

```text
localhost:9042
```

Default development configuration in the original code:

```text
Username: cassandra
Password: cassandra
```

These credentials should be replaced in a secure deployment.

**Note:** The ZIP does not include a complete Cassandra schema or database initialization script. The required tables must be recreated according to the queries in the backend source files.

### Keycloak

Keycloak provides identity and access management.

Original configuration:

```text
URL: http://localhost:8080
Realm: ENT-Realm
Client: ent-frontend
```

The authentication backend uses the Keycloak OpenID Connect token endpoint and public signing keys to authenticate and validate users.

The realm, client, roles, and credentials must be configured before authentication can work.

### MinIO

MinIO is used for storing course documents and other uploaded files.

Original configuration:

```text
Endpoint: localhost:9000
Bucket: cours-files
```

The course management service uses Boto3 with the S3-compatible MinIO API.

The backend checks for the configured bucket and attempts to create it if it does not exist.

### Ollama

Ollama provides local language-model inference.

Original configuration:

```text
URL: http://localhost:11434
Model: tinyllama
```

Install and download the model:

```bash
ollama pull tinyllama
```

The chatbot backend communicates with the Ollama API to generate streamed responses.

---

##  Application Ports

The following table summarizes the original development configuration and recommended frontend adjustment.

| Component | Port | Protocol |
|---|---:|---|
| React / Vite frontend | 5173 (recommended) | HTTP |
| Authentication API | 8000 | HTTP |
| Course Management API | 8001 | HTTP |
| Registration API | 8002 | HTTP |
| Administration API | 8003 | HTTP |
| AI Chatbot API | 8004 | HTTP |
| Keycloak | 8080 | HTTP |
| MinIO API | 9000 | HTTP |
| Cassandra | 9042 | TCP |
| Ollama | 11434 | HTTP |

**Important:** The original Vite configuration specifies port `8080`, which conflicts with the original Keycloak configuration when both services run on the same host.

To avoid this conflict, configure Vite to use port `5173`.

---

##  Installation and Configuration

### Prerequisites

Install the following tools before running the project:

- Node.js and npm.
- Python 3.
- Apache Cassandra.
- Keycloak.
- MinIO.
- Ollama.

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/ENT-Project.git

cd ENT-Project
```

### 2. Frontend Installation

Install the frontend dependencies:

```bash
npm install
```

Update `vite.config.ts`:

```typescript
server: {
  host: "::",
  port: 5173,
},
```

### 3. Backend Environment Setup

Create a Python virtual environment:

**Windows:**

```powershell
python -m venv venv

.\venv\Scripts\activate
```

**Linux / macOS:**

```bash
python3 -m venv venv

source venv/bin/activate
```

Install the dependencies:

```bash
pip install -r backend/requirements.txt
```

Install additional dependencies imported by the backend:

```bash
pip install cassandra-driver python-keycloak python-dateutil PyJWT boto3 requests
```

### 4. Infrastructure Configuration

Start and configure:

1. Apache Cassandra and the `my_keyspace` keyspace.
2. Keycloak with the `ENT-Realm` realm and `ent-frontend` client.
3. MinIO with the `cours-files` bucket.
4. Ollama with the TinyLlama model.

Ensure that the credentials and service URLs match the backend configuration.

---

##  Running the Application

Each backend service must be started in a separate terminal.

Activate the Python virtual environment in every backend terminal.

### Terminal 1 – Authentication API

```powershell
cd backend

uvicorn test:app --reload --port 8000
```

### Terminal 2 – Course Management API

```powershell
cd Minio-backend

uvicorn main:app --reload --port 8001
```

### Terminal 3 – Registration API

```powershell
cd backend

uvicorn regiter:app --reload --port 8002
```

### Terminal 4 – Administration API

```powershell
cd backend

uvicorn admin_backend:app --reload --port 8003
```

### Terminal 5 – AI Chatbot API

```powershell
cd backend

uvicorn chat:app --reload --port 8004
```

### Terminal 6 – Frontend

From the project root:

```bash
npm run dev
```

Open the application:

**http://localhost:5173**

All external infrastructure services must also be running.

---

##  API Documentation

FastAPI automatically generates interactive Swagger documentation.

Once the services are running, access:

| Service | Swagger UI |
|---|---|
| Authentication | http://localhost:8000/docs |
| Course Management | http://localhost:8001/docs |
| Registration | http://localhost:8002/docs |
| Administration | http://localhost:8003/docs |
| AI Chatbot | http://localhost:8004/docs |

You can use Swagger UI to inspect endpoints, review request schemas, and test API operations.

---

##  Authentication and Authorization

The authentication workflow is based on Keycloak and JWT.

The general process is:

1. The user submits login credentials through the frontend.
2. The frontend sends the credentials to the authentication API.
3. The authentication API forwards the request to Keycloak.
4. Keycloak validates the credentials and returns tokens.
5. The backend validates the access token using Keycloak's public signing keys.
6. User information and roles are extracted from the token.
7. The frontend stores the authentication information and uses the token for subsequent API requests.

The application defines the following realm roles:

- `student`
- `teacher`
- `admin`

Role information is used to determine access to the different application sections.

---

##  AI Chatbot Integration

The platform integrates a locally hosted language model through Ollama.

### AI Workflow

```text
User Message
     |
     v
React Chat Interface
     |
     v
FastAPI Chatbot Service
     |
     v
Ollama API
     |
     v
TinyLlama Model
     |
     v
Generated Response
     |
     v
Streaming to Frontend
```

The chatbot backend checks the availability of Ollama and verifies that the configured model is installed before generating a response.

The generation process uses streaming to progressively return the model output to the client.

---

##  Security Considerations

Before deploying this project or publishing it in a public GitHub repository:

- Never commit `.env` files or API secrets.
- Store credentials in environment variables.
- Rotate any credentials previously exposed in source code.
- Replace default MinIO and Cassandra credentials.
- Configure CORS with trusted frontend origins.
- Use HTTPS in production.
- Review Keycloak client configuration and authentication flows.
- Apply appropriate authorization checks to all sensitive endpoints.
- Avoid exposing database or storage services publicly.

The current repository represents an academic development version and should undergo additional security hardening before production use.

---

##  Troubleshooting

### Frontend cannot connect to the backend

Check that all required FastAPI services are running and that their ports match the frontend URLs.

### Port 8080 is already in use

The original Vite and Keycloak configurations both use port `8080`.

Change the frontend development port to `5173`.

### Cassandra connection error

Verify that Cassandra is running, that port `9042` is accessible, and that the `my_keyspace` keyspace and required tables exist.

### Keycloak authentication failure

Verify the Keycloak URL, realm name, client ID, client credentials, and configured roles.

### MinIO upload or download failure

Verify that MinIO is running on port `9000`, that the credentials are correct, and that the `cours-files` bucket exists.

### Chatbot is unavailable

Verify Ollama:

```bash
ollama list
```

If TinyLlama is not installed:

```bash
ollama pull tinyllama
```

Check the chatbot health endpoint:

```text
http://localhost:8004/health
```

---

##  Future Improvements

Potential improvements for the platform include:

- Docker Compose orchestration for all services.
- Centralized environment-based configuration.
- Database schema and initialization scripts.
- Automated testing for frontend and backend.
- Improved API documentation.
- Enhanced role-based authorization.
- Improved messaging and real-time communication.
- More advanced AI models and conversational capabilities.
- CI/CD pipelines for automated testing and deployment.
- Production deployment with HTTPS and secure infrastructure.

---

##  Author

**Fatima Zahra Lasfar**

Bachelor's Degree in Big Data & Artificial Intelligence

GitHub: [FatimaZahraLasfar](https://github.com/FatimaZahraLasfar)

Portfolio: [My Portfolio](https://fatimazahralasfar.github.io/My-Portfolio/)

---

##  License

This project was developed for academic purposes.

A formal license can be added if the project is intended for public reuse or distribution.
