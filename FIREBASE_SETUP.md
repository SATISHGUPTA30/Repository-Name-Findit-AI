# Firebase Setup for Findit AI

Use this only when you want real Google Sign-In, Firestore database, and Storage image upload.
If Firebase values are blank, the app runs in demo/local mode.

## 1. Create Firebase project

1. Go to Firebase Console.
2. Create project.
3. Add a Web App.
4. Copy the Firebase config values into `.env.local`.

```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

## 2. Enable Google Sign-In

Firebase Console → Authentication → Sign-in method → Google → Enable.

## 3. Create Firestore Database

Firebase Console → Firestore Database → Create database.

For quick college demo, use test mode first. For custom rules, use `firestore.rules` from this project.

## 4. Enable Storage

Firebase Console → Storage → Get started.

For custom rules, use `storage.rules` from this project.

## 5. Admin access

Use email first because it is easiest:

```env
NEXT_PUBLIC_ADMIN_EMAIL=s30gupta11500@gmail.com
```

After real Firebase login, you can also use UID:

```env
NEXT_PUBLIC_ADMIN_UID=your_firebase_auth_uid
```

## 6. Restart server after editing env

```bash
Ctrl + C
npm run dev
```
