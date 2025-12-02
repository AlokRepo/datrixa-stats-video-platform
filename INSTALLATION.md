
# Datrixa - Stats Video Platform: Installation & Deployment Guide

This guide provides a complete walkthrough for setting up, running, and deploying the Datrixa Stats Video Platform.

## 1. Prerequisites

Before you begin, ensure you have the following installed and configured:

- **Node.js**: Version 18.x or higher. [Download here](https://nodejs.org/)
- **FFmpeg**: The core video processing engine. It must be installed and accessible in your system's PATH.
  - **macOS (via Homebrew)**: `brew install ffmpeg`
  - **Ubuntu/Debian**: `sudo apt update && sudo apt install ffmpeg`
  - **Windows**: Download a static build from [ffmpeg.org](https://ffmpeg.org/download.html) and add the `bin` directory to your system's PATH.
- **Firebase Account**: You will need a Firebase project to manage authentication, database, and hosting. [Create a project here](https://console.firebase.google.com/).
- **Firebase CLI**: `npm install -g firebase-tools`

---

## 2. Local Installation & Setup

Follow these steps to get the application running on your local machine.

### Step 2.1: Clone & Install Dependencies
```bash
# Clone the repository (if you haven't already)
git clone https://github.com/your-repo/datrixa-stats-video-platform.git
cd datrixa-stats-video-platform

# Install all required npm packages
npm install
```

### Step 2.2: Configure Firebase Admin (Backend)
The backend needs a service account key to communicate with Firebase services (Firestore, Auth).

1.  Go to your **Firebase Project Settings** -> **Service accounts**.
2.  Click **"Generate new private key"** and save the downloaded JSON file.
3.  **Rename** the file to `serviceAccountKey.json`.
4.  **Place** this file inside the `/server` directory.

**IMPORTANT**: This file contains sensitive credentials. **Never** commit `serviceAccountKey.json` to a public repository. Add it to your `.gitignore` file immediately.

### Step 2.3: Configure Firebase Client (Frontend)
The frontend needs your Firebase project's web app configuration.

1.  In your **Firebase Project Settings**, under the **"General"** tab, scroll down to "Your apps".
2.  If you don't have a web app, create one.
3.  Find the `firebaseConfig` object and copy its contents.
4.  Paste this configuration into `/server/firebaseConfig.js`, replacing the placeholder values.
5.  You will also need to replace the placeholder config in `public/js/app.js` for the client-side to connect to Firebase.

---

## 3. Running for Local Development

To run the application locally with hot-reloading (restarts the server on file changes):

```bash
npm run dev
```

The application will be accessible at **http://localhost:3000**.

To run the application in standard mode:
```bash
npm start
```

---

## 4. Production Deployment

This project is designed to be deployed using **Firebase Hosting** for the frontend and **Cloud Functions for Firebase** for the backend API.

### Step 4.1: Initialize Firebase
In your project root, run:
```bash
firebase login
firebase init
```
When prompted, select the following features:
- **Firestore**: Use existing rules.
- **Functions**: Choose JavaScript, and accept defaults.
- **Hosting**: Configure as a single-page app, set the public directory to `public`, and **do not** overwrite `index.html`.

### Step 4.2: Configure `firebase.json`
After initialization, your `firebase.json` file should be modified to direct API traffic to your Cloud Function. This turns Firebase Hosting into a proxy for your backend.

```json
{
  "hosting": {
    "public": "public",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "/api/**",
        "function": "api"
      }
    ]
  },
  "functions": {
    "source": "functions"
  }
}
```

### Step 4.3: Deploy the Backend to Cloud Functions
You need to set up the `functions` directory to run your Express app.

1.  Move the backend server logic into the `functions` directory. Your `functions/index.js` should look like this:

    ```javascript
    const functions = require("firebase-functions");
    const express = require("express");
    // ... all other requires from your server.js

    const app = express();
    // ... all your middleware and routes from server.js

    exports.api = functions.https.onRequest(app);
    ```

2.  Copy your `package.json` dependencies into the `functions/package.json`.

3.  Deploy the function:
    ```bash
    firebase deploy --only functions
    ```

### Step 4.4: Deploy the Frontend to Firebase Hosting
```bash
firebase deploy --only hosting
```

Your application is now live!

---

## 5. Database Setup (Firestore)

The backend logic assumes the following Firestore collections exist:

- **`projects`**: Stores user-created video projects.
  - `{userId, name, dataset, settings, createdAt, updatedAt}`
- **`users`**: (Optional, for more detailed user profiles)
  - `{email, displayName, createdAt}`

When a user saves a project, a new document is created in the `projects` collection, linked by their Firebase Auth UID.

---

## 6. Troubleshooting

- **FFmpeg command not found**: Ensure FFmpeg is installed correctly and its `bin` directory is in your system's PATH.
- **Firebase Authentication Errors (Client)**: Double-check that the `firebaseConfig` in `public/js/app.js` is correct and that Firebase Authentication is enabled in your Firebase console.
- **Server Errors (500)**: Check the server logs. If running locally, check your terminal. If deployed, check the Cloud Functions logs in the Firebase console. This is often due to a missing `serviceAccountKey.json` or incorrect Firestore permissions.

---

## 7. API Documentation

All endpoints are prefixed with `/api` when deployed.

### `POST /upload`
- **Description**: Uploads a CSV data file.
- **Auth**: Required.
- **Body**: `multipart/form-data` with the file.
- **Response**:
  - `200 OK`: `{ "success": true, "message": "File uploaded successfully!" }`

### `POST /save`
- **Description**: Saves a user's project to Firestore.
- **Auth**: Required.
- **Body**:
  ```json
  {
    "name": "My Project",
    "dataset": { ... },
    "settings": { ... }
  }
  ```
- **Response**:
  - `200 OK`: `{ "success": true, "projectId": "firestore-doc-id" }`

### `GET /project/:id`
- **Description**: Retrieves a specific project.
- **Auth**: Required (user must own the project).
- **URL Params**: `id` (the Firestore document ID of the project).
- **Response**:
  - `200 OK`: `{ "success": true, "project": { ... } }`
  - `404 Not Found`: If the project doesn't exist.

### `POST /export`
- **Description**: Renders and exports a video.
- **Auth**: Required.
- **Body**:
  ```json
  {
    "frames": ["data:image/png;base64,...", ...],
    "format": "mp4"
  }
  ```
- **Response**:
  - `200 OK`: A video file (`video/mp4` or `video/webm`).
  - `500 Internal Server Error`: If FFmpeg fails.
