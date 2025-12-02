
const express = require('express');
const multer = require('multer');
const { Firestore } = require('@google-cloud/firestore');
const admin = require('firebase-admin');
const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');
const path = require('path');
const busboy = require('busboy');

// --- Firebase Initialization ---
let db;
try {
  // **IMPORTANT**: Replace with your Firebase project's service account key.
  // You can download this from the Firebase Console: Project settings > Service accounts
  const serviceAccount = require('./serviceAccountKey.json'); // **Replace with your key file**

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: `https://<YOUR-PROJECT-ID>.firebaseio.com` // **Replace with your project ID**
  });

  db = admin.firestore();
} catch (error) {
  console.log('***********************************************************************');
  console.log('** Firebase service account key not found or invalid.                **');
  console.log('** Running in dev mode. Certain features will be disabled.         **');
  console.log('** To enable all features, please configure your Firebase project. **');
  console.log('** See server/.env.example for more details.                       **');
  console.log('***********************************************************************');
}


// --- Express App Setup ---
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public'))); // Serve static files from 'public' folder

// --- Middleware for Authentication (Placeholder) ---
const authenticate = (req, res, next) => {
  // **TODO**: Implement actual authentication logic here.
  // For example, verify a JWT token from the client.
  // For now, we'll just simulate a user being logged in.
  req.user = { id: 'test-user-id' }; // Replace with actual user data
  next();
};

// --- File Upload Handling (Multer) ---
const upload = multer({ dest: 'uploads/' });

// --- API Routes ---

// **1. File Upload Route**
app.post('/upload', authenticate, (req, res) => {
  const bb = busboy({ headers: req.headers });
  bb.on('file', (name, file, info) => {
    const saveTo = path.join(__dirname, '..', 'uploads', info.filename);
    file.pipe(fs.createWriteStream(saveTo));
  });
  bb.on('close', () => {
    res.json({ success: true, message: 'File uploaded successfully!' });
  });
  req.pipe(bb);
});


// **2. Save Project Route**
if (db) {
  app.post('/save', authenticate, async (req, res) => {
    try {
      const { dataset, settings, name } = req.body;
      const userId = req.user.id;

      const projectData = {
        userId,
        name,
        dataset,
        settings,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      const docRef = await db.collection('projects').add(projectData);
      res.json({ success: true, projectId: docRef.id });
    } catch (error) {
      console.error('Error saving project:', error);
      res.status(500).json({ success: false, message: 'Failed to save project.' });
    }
  });
} else {
  app.post('/save', (req, res) => {
    res.status(503).json({
      success: false,
      message: 'Firebase not configured. Cannot save project.'
    });
  });
}


// **3. Get Project Route**
if (db) {
  app.get('/project/:id', authenticate, async (req, res) => {
    try {
        const projectId = req.params.id;
        const doc = await db.collection('projects').doc(projectId).get();

        if (!doc.exists) {
            return res.status(404).json({ success: false, message: 'Project not found.' });
        }

        // **Security Check**: Ensure the user has permission to access this project
        if (doc.data().userId !== req.user.id) {
            return res.status(403).json({ success: false, message: 'Unauthorized.' });
        }

        res.json({ success: true, project: doc.data() });
    } catch (error) {
        console.error('Error getting project:', error);
        res.status(500).json({ success: false, message: 'Failed to get project.' });
    }
  });
} else {
  app.get('/project/:id', (req, res) => {
    res.status(503).json({
      success: false,
      message: 'Firebase not configured. Cannot get project.'
    });
  });
}

// **4. Video Export Route**
app.post('/export', authenticate, async (req, res) => {
  try {
    const { frames, format } = req.body; // Expects an array of base64 encoded frame images
    const videoId = `video-${Date.now()}`;
    const outputPath = path.join(__dirname, '..', 'exports', `${videoId}.${format}`);
    const framesDir = path.join(__dirname, '..', 'frames', videoId);

    if (!fs.existsSync(framesDir)) {
      fs.mkdirSync(framesDir, { recursive: true });
    }

    // 1. Decode and save frames
    for (let i = 0; i < frames.length; i++) {
      const framePath = path.join(framesDir, `frame-${String(i).padStart(5, '0')}.png`);
      const data = frames[i].replace(/^data:image\/png;base64,/, '');
      fs.writeFileSync(framePath, data, 'base64');
    }

    // 2. Use FFmpeg to create the video
    ffmpeg(path.join(framesDir, 'frame-%05d.png'))
      .inputFPS(25)
      .output(outputPath)
      .on('end', () => {
        // 3. Clean up frames directory
        fs.rmdirSync(framesDir, { recursive: true });
        // 4. Send video back
        res.download(outputPath);
      })
      .on('error', (err) => {
        console.error('FFmpeg error:', err);
        res.status(500).json({ success: false, message: 'Failed to export video.' });
      })
      .run();

  } catch (error) {
    console.error('Error exporting video:', error);
    res.status(500).json({ success: false, message: 'Failed to export video.' });
  }
});


// --- Error Handling Middleware ---
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something broke!');
});

// --- Start Server ---
app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
