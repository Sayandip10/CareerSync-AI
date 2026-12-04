CareerSync AI
AI-Powered Job Portal & Smart Recruitment Platform
CareerSync AI is a full-stack recruitment platform connecting students and recruiters. It supports job discovery, applications, recruiter workflows, and AI-assisted resume skill analysis and job recommendations.
Live Demo · GitHub Repository
Features
Students
Register and sign in
Browse and search job listings
View job details and apply for jobs
Manage a profile and upload a resume
Analyze a PDF resume using an AI service
Review detected skills and receive personalized job recommendations
Recruiters
Register and sign in as a recruiter
Create and manage company profiles
Post and update job listings
Review applicants and manage application statuses
Tech Stack
Layer	Technologies
Frontend	React, Vite
Backend	Node.js, Express.js
Database	MongoDB, Mongoose
AI service	Python, FastAPI, custom BiLSTM model
Authentication	JWT, HTTP-only cookies
File uploads	Cloudinary
Deployment	Vercel (frontend), Render (Node.js and Python services)
Architecture
```text
React / Vite frontend (Vercel)
        |
        v
Node.js / Express REST API (Render)
        |                     \
        v                      v
MongoDB Atlas           Python / FastAPI (Render)
                              |
                              v
                       BiLSTM resume analysis
```
The frontend communicates with the Express backend. The backend manages authentication, jobs, companies, applications, and database operations. Resume analysis requests are forwarded to the Python FastAPI service, which runs the custom BiLSTM-based analysis workflow.
Live Deployment
Frontend: https://jobportal-yt-main-peach.vercel.app
Backend health: https://jobportal-yt-main-1-wb7u.onrender.com/health
AI service health: https://jobportal-yt-main-830w.onrender.com/health
> **Demo note:** Render free instances can spin down after inactivity. The first AI analysis request may take longer while the Python service starts, and an initial request may need to be retried.
Running Locally
This repository contains a React frontend, an Express backend, and a separate Python AI service. Install dependencies and configure environment variables for each service according to its folder structure and existing configuration.
Typical development steps:
Clone the repository.
Install Node.js dependencies for the frontend and backend using `npm install` in their respective directories.
Configure the backend's MongoDB connection, JWT secret, Cloudinary credentials, frontend CORS origins, and AI service URL using environment variables.
Install the Python AI service's dependencies from its requirements file and configure its model artifacts.
Start each service using the scripts and commands defined in the repository.
Do not commit `.env` files, API keys, database credentials, or model secrets.
Deployment Notes
The React frontend is deployed to Vercel.
The Express API and Python FastAPI service are deployed separately on Render.
For React Router deep links, Vercel should be configured to rewrite frontend routes to `index.html`.
After changing the GitHub repository name, confirm that Vercel and Render remain connected to the renamed repository.
Project Purpose
Built as a hands-on learning and portfolio project to practice full-stack development, REST API integration, role-based workflows, deployment, and integration of a custom machine-learning model into a web application.
Author
Sayandip · GitHub
