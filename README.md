# CareLink Clinic Management System
Express + MongoDB (Mongoose) + HTML/CSS/JS front end. Author: Tendo Gavas (BIT/BU/R/0011)

## Run locally (VS Code)
1. Install Node.js 18+ and open this folder in VS Code.
2. Copy `.env.example` to `.env` and paste your MongoDB Atlas connection string into `MONGODB_URI`.
3. Terminal: `npm install` then `npm start`, then open http://localhost:3000
Sample data (4 collections) is inserted automatically the first time the app starts. `npm run seed` resets it.

## MongoDB Atlas (free)
1. Create a free M0 cluster at mongodb.com/atlas, add a database user.
2. Network Access > Add IP Address > Allow access from anywhere (0.0.0.0/0).
3. Connect > Drivers > copy the connection string (works in Compass too).

## Deploy on Render (no code changes)
1. Push this folder to a GitHub repository.
2. Render > New > Web Service (or Blueprint, which reads render.yaml) > pick the repo.
3. Build command `npm install`, start command `npm start` (already in render.yaml).
4. Environment > add `MONGODB_URI` = your Atlas connection string. Deploy.
The live link appears at the top of the Render dashboard. Free instances sleep after inactivity, so the first load can take about 50 seconds.
