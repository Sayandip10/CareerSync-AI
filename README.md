# CareerSync AI 🚀
### AI-Powered Job Portal & Smart Recruitment Platform
A full-stack job portal for students and recruiters, featuring job discovery, applications, recruiter management, and AI-assisted resume analysis and job recommendations.
Live application: https://jobportal-yt-main-peach.vercel.app
Overview
The application connects students seeking opportunities with recruiters managing openings and applicants. A separate Python FastAPI service hosts a custom BiLSTM-based resume analysis workflow, integrated with the Node.js API. 
Features
Students
Register, sign in, and manage a profile.
Browse and search job openings, view descriptions, and apply.
Upload a PDF resume for AI-assisted skill analysis.
Review and approve extracted skills and explore recommended jobs.
Recruiters
Register and sign in with a recruiter account.
Create and manage company profiles, including company logos.
Publish and update job postings.
Review applicants and update application statuses.
Platform
Role-based access controls and authenticated API routes.
MongoDB-backed data persistence.
Cloudinary-backed uploads.
Separate web frontend, Node.js API, and Python AI inference service.
Tech Stack
Layer	Technologies
Frontend	React, Vite, Redux Toolkit, React Router, Tailwind CSS
Backend	Node.js, Express.js, REST APIs
Database	MongoDB, Mongoose
Authentication	JWT, HTTP-only cookies, bcrypt
AI service	Python, FastAPI, custom BiLSTM model
Uploads	Cloudinary, Multer
Deployment	Vercel (frontend), Render (Node.js and Python services)
Architecture
```text
React + Vite frontend (Vercel)
          |
          | HTTP requests / authenticated sessions
          v
Node.js + Express API (Render) ----> MongoDB Atlas
          |                  \
          |                   ---> Cloudinary (uploads)
          |
          | Resume analysis request
          v
Python + FastAPI AI service (Render)
          |
          v
Custom BiLSTM-based analysis
```
Running Locally
You will need Node.js, npm, Python, and access to MongoDB and Cloudinary. The repository's folder names and AI-service installation instructions should be checked before following these commands.
Frontend
```bash
cd frontend
npm install
npm run dev
```
Set the frontend's `VITE_API_BASE_URL` to the local Node.js API URL (for example, `http://localhost:8000`).
Node.js API
```bash
cd backend
npm install
npm run dev
```
Configure environment variables for your MongoDB connection, JWT signing secret, Cloudinary credentials, frontend CORS origins, and Python AI service URL. Refer to the names used in the backend source code; never commit actual secrets.
Python AI service
Install the dependencies specified by the AI service's Python requirements file, configure its model assets, and start the FastAPI application according to that service's setup. For a local development environment, the service has previously been run on port `8001`.
Deployment
Frontend: https://jobportal-yt-main-peach.vercel.app
Node.js API health: https://jobportal-yt-main-1-wb7u.onrender.com/health
Python AI health: https://jobportal-yt-main-830w.onrender.com/health
Free-tier hosting note: Render instances may spin down when idle. The first AI analysis request after inactivity can take longer while the service starts; retrying after it wakes may be necessary.
Future Improvements
More reliable cold-start handling for AI inference.
Expanded automated integration tests.
Improved pagination and filtering for large job catalogs.
Project Purpose
Built as a full-stack development and applied AI learning project, demonstrating frontend development, REST API design, database modeling, authentication, cloud deployment, and integration of a Python machine-learning service.
