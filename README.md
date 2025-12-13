# Chesskel API

Minimal Express API with JSON file storage to back your Android app.

## Endpoints

- `GET /health` – health check
- `POST /users` – create user
  - body: `{ "nombre": string, "email": string, "passwordHash": string }`
- `GET /users/:id` – fetch user by id
- `GET /users/by-email/:email` – fetch user by email
- `PATCH /users/:id/profile` – update profile fields
  - body: `{ "profileImageUri": string|null, "location": string|null }`
- `POST /upload/image` – upload profile image (replaces existing for the user, deleting old one)
  - Query param: `?userId=<id>` (required)
  - multipart/form-data with `image` field; returns `{ "imageUrl": "https://..." }`
- `PATCH /users/by-email/:email/profile` – upsert profile by email (creates user if missing)
  - body: `{ "profileImageUrl": string|null, "location": string|null, "nombre"?: string, "passwordHash": string }`
- `POST /auth/login` – email + passwordHash login
  - body: `{ "email": string, "passwordHash": string }`

Responses return the app-friendly shape:

```json
{
  "id": 1,
  "name": "Nombre",
  "email": "email@example.com",
  "profileImageUrl": null,
  "location": "Pais / Provincia / Ciudad"
}
```

## Run locally

```powershell
# From d:\apiAzure
npm install
npm run dev
```

Data file `data/users.json` is created on first run.

## Notes

- Passwords: API expects a `passwordHash` (same as your app). If you need plaintext passwords, switch to hashing server-side and compare.
- Auth: No tokens/JWT yet. You can add JWT later.
- Storage: No database installation needed; users persist to `data/users.json`.
- CORS enabled by default.
