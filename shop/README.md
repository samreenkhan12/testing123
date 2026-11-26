# Velvet Noir — E-Commerce Site (Firebase + Cloudinary)

A complete e-commerce site: storefront, product details, cart, cash-on-delivery
checkout, and a full admin panel (add / edit / delete products, manage orders).

## Files
```
index.html          storefront (home + product grid)
product.html         product details page
cart.html            shopping cart
checkout.html        delivery details + Cash on Delivery order placement
login.html           sign in / sign up (same form for users & admins)
admin.html           admin panel (products + orders)
css/style.css        all styling
js/firebase-config.js  <-- YOU MUST EDIT THIS FILE
js/ui.js              shared helpers (toasts, cart storage, 3D tilt, loader)
js/auth-guard.js      route protection by role
js/main.js            storefront logic
js/product.js         product detail logic
js/cart.js            cart logic
js/checkout.js        checkout / order placement
js/admin.js           admin CRUD + orders logic
```

## 1. Firebase setup
1. Go to https://console.firebase.google.com → Create a project.
2. Project Settings → General → "Your apps" → Add a Web app → copy the config object.
3. Paste those values into `js/firebase-config.js` → `firebaseConfig`.
4. Authentication → Sign-in method → enable **Email/Password**.
5. Firestore Database → Create database (start in production mode is fine — see rules below).

### Set who is "admin"
In `js/firebase-config.js`:
```js
const ADMIN_EMAILS = ["admin@shop.com"];
```
Add any email(s) you want to log in as admin. Anyone else who signs up is a normal
customer. Just create an account on the Sign Up form using one of these emails —
you'll automatically be routed to the Admin Panel on every login.

### Firestore Security Rules
Paste this into Firestore → Rules (replace `admin@shop.com` with your real admin email(s)):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null &&
        request.auth.token.email in ['admin@shop.com'];
    }
    match /products/{productId} {
      allow read: if request.auth != null;
      allow write: if isAdmin();
    }
    match /orders/{orderId} {
      allow create: if request.auth != null;
      allow read: if request.auth != null &&
        (resource.data.userId == request.auth.uid || isAdmin());
      allow update: if isAdmin();
    }
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## 2. Cloudinary setup (for product images)
1. Go to https://cloudinary.com → sign up (free tier is fine) → copy your **Cloud name**
   from the Dashboard.
2. Settings → Upload → scroll to "Upload presets" → Add upload preset →
   set **Signing Mode = Unsigned** → Save → copy the preset name.
3. In `js/firebase-config.js`:
```js
const CLOUDINARY_CLOUD_NAME = "your_cloud_name";
const CLOUDINARY_UPLOAD_PRESET = "your_unsigned_preset_name";
```

## 3. Run it
Any static file server works (Firebase requires http/https, not `file://`), e.g.:
```
npx serve .
```
or deploy straight to Firebase Hosting:
```
npm install -g firebase-tools
firebase login
firebase init hosting   (choose this folder as the public directory)
firebase deploy
```

## How it works
- **Sign up / Sign in** (`login.html`) uses Firebase Auth (email/password).
- On login, the app checks the email against `ADMIN_EMAILS`:
  - Admin → redirected to `admin.html`
  - Everyone else → redirected to `index.html`
- **Admin Panel** (`admin.html`): Add/Edit/Delete products, each with multi-image
  upload straight to Cloudinary (drag & drop or click to upload). Products save to
  the Firestore `products` collection and instantly appear on the storefront and
  in the admin product table with Edit/Delete buttons. Admin can also view all
  orders and update their status.
- **Storefront** (`index.html`): loads products live from Firestore, with category
  filter chips, glowing 3D-tilt product cards.
- **Product Details** (`product.html?id=...`): shows full description, gallery,
  price, stock, and Add to Cart / Buy Now.
- **Cart** (`cart.html`): stored in `localStorage` per browser, quantity controls,
  live order summary.
- **Checkout** (`checkout.html`): simple form (name, phone, address, city) —
  **Cash on Delivery is the only payment method**. Places an order document in the
  Firestore `orders` collection and decrements product stock.

## Notes / things you may want to customize
- Cart is stored in `localStorage` (not tied to Firestore) to keep things simple —
  it persists per-browser even after logout.
- Admin emails are a simple allow-list rather than a Firestore role field, so no
  extra setup is required — just add your email(s) in `firebase-config.js`.
- Swap the Unsplash hero image in `index.html` for your own brand photography.
