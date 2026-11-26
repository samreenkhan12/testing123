/* ============================================================
   FIREBASE + CLOUDINARY CONFIG
   1. Replace the firebaseConfig values below with your own
      (Firebase Console > Project Settings > General > Your apps > SDK config)
   2. Enable "Email/Password" sign-in in Firebase Console > Authentication > Sign-in method
   3. Create a Firestore database (Firebase Console > Firestore Database > Create)
   4. Replace CLOUDINARY_CLOUD_NAME and CLOUDINARY_UPLOAD_PRESET below
      (Cloudinary Dashboard > Settings > Upload > Add an "unsigned" upload preset)
   5. List the email address(es) that should be treated as ADMIN accounts.
      Any other registered account is treated as a normal customer.
   ============================================================ */

const firebaseConfig = {
  apiKey: "AIzaSyDHJ9omPy9aU47soZLOVNF2tDVUgDJR2p8",
  authDomain: "my-e-commerce-web-bcfe1.firebaseapp.com",
  projectId: "my-e-commerce-web-bcfe1",
  storageBucket: "my-e-commerce-web-bcfe1.firebasestorage.app",
  messagingSenderId: "814254449797",
  appId: "1:814254449797:web:b0da94d79545e2fce235ec"
};


// Cloudinary (used only for uploading product images from the Admin Panel)
const CLOUDINARY_CLOUD_NAME = "YOUR_CLOUD_NAME";
const CLOUDINARY_UPLOAD_PRESET = "YOUR_UNSIGNED_UPLOAD_PRESET";

// Any email in this list logs in as ADMIN. Everyone else is a normal user.
const ADMIN_EMAILS = ["admin@shop.com"];

// ---- init (compat SDK loaded via <script> tags in each HTML file) ----
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

function isAdminEmail(email){
  return ADMIN_EMAILS.map(e=>e.toLowerCase()).includes((email||"").toLowerCase());
}

async function uploadToCloudinary(file, onProgress){
  return new Promise((resolve, reject)=>{
    const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (e)=>{
      if(e.lengthComputable && onProgress) onProgress(Math.round((e.loaded/e.total)*100));
    };
    xhr.onload = ()=>{
      try{
        const data = JSON.parse(xhr.responseText);
        if(data.secure_url) resolve(data.secure_url);
        else reject(data.error?.message || "Upload failed");
      }catch(err){ reject("Upload failed"); }
    };
    xhr.onerror = ()=> reject("Network error during upload");
    xhr.send(fd);
  });
}
