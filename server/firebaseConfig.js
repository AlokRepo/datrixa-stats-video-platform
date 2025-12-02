
// --- Firebase Client-Side Configuration ---

// **IMPORTANT**: Replace with your Firebase project's configuration.

// You can find this in the Firebase Console: Project settings > General > Your apps

const firebaseConfig = {

  apiKey: "YOUR_API_KEY",

  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",

  projectId: "YOUR_PROJECT_ID",

  storageBucket: "YOUR_PROJECT_ID.appspot.com",

  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",

  appId: "YOUR_APP_ID"

};



// --- Firestore Database Schema (for reference) ---



/*

* **Collection: users**

*   - docId: Firebase Auth UID

*   - fields:

*     - email: user's email

*     - displayName: user's display name

*     - createdAt: timestamp

*/



/*

* **Collection: projects**

*   - docId: auto-generated ID

*   - fields:

*     - userId: UID of the user who owns the project

*     - name: project name

*     - dataset: {

*         name: name of the uploaded CSV file,

*         data: array of objects representing CSV rows

*       }

*     - settings: {

*         title: video title,

*         font: font family,

*         color: color scheme,

*         duration: animation duration,

*         // ... other D3 animation settings

*       }

*     - createdAt: timestamp

*     - updatedAt: timestamp

*/



module.exports = firebaseConfig;

