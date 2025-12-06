import express from "express";
import morgan from "morgan";
import cors from "cors";
import {
  createUser,
  getUserById,
  getUserByEmail,
  updateUserProfile,
} from "./users.repo.js";

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/health", (req, res) => {
  res.json({ ok: true, service: "chesskel-api" });
});

// Create user
app.post("/users", (req, res) => {
  const { nombre, email, passwordHash } = req.body || {};
  if (!nombre || !email || !passwordHash) {
    return res
      .status(400)
      .json({ error: "nombre, email y passwordHash son requeridos" });
  }
  try {
    const user = createUser({ nombre, email, passwordHash });
    return res.status(201).json(toUser(user));
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) {
      return res.status(409).json({ error: "Email ya existe" });
    }
    return res.status(500).json({ error: "Error creando usuario" });
  }
});

// Get user by id
app.get("/users/:id", (req, res) => {
  const id = Number(req.params.id);
  const user = getUserById(id);
  if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
  return res.json(toUser(user));
});

// Get user by email (lookup)
app.get("/users/by-email/:email", (req, res) => {
  const email = req.params.email;
  const user = getUserByEmail(email);
  if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
  return res.json(toUser(user));
});

// Update profile
app.patch("/users/:id/profile", (req, res) => {
  const id = Number(req.params.id);
  const { profileImageUri = null, location = null } = req.body || {};
  const updated = updateUserProfile(id, { profileImageUri, location });
  if (!updated) return res.status(404).json({ error: "Usuario no encontrado" });
  return res.json(toUser(updated));
});

// Update or create by email: upsert profile
app.patch("/users/by-email/:email/profile", (req, res) => {
  const email = req.params.email;
  const { profileImageUri = null, location = null, nombre, passwordHash } =
    req.body || {};

  const existing = getUserByEmail(email);
  if (existing) {
    const updated = updateUserProfile(existing.id, { profileImageUri, location });
    return res.json(toUser(updated)); // 200 OK
  }

  // Not existing: create then update
  try {
    const newUser = createUser({
      nombre: nombre || email.split("@")[0],
      email,
      passwordHash: passwordHash || "",
    });
    const applied = updateUserProfile(newUser.id, { profileImageUri, location });
    return res.status(201).json(toUser(applied)); // 201 Created
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) {
      // Race: someone created it concurrently
      const found = getUserByEmail(email);
      if (!found) return res.status(500).json({ error: "Error creando usuario" });
      const applied = updateUserProfile(found.id, { profileImageUri, location });
      return res.json(toUser(applied));
    }
    return res.status(500).json({ error: "Error creando usuario" });
  }
});

// Login: email + passwordHash
app.post("/auth/login", (req, res) => {
  const { email, passwordHash } = req.body || {};
  if (!email || !passwordHash) {
    return res
      .status(400)
      .json({ error: "email y passwordHash son requeridos" });
  }
  const user = getUserByEmail(email);
  if (!user) return res.status(401).json({ error: "Credenciales inválidas" });
  if (user.password_hash !== passwordHash) {
    return res.status(401).json({ error: "Credenciales inválidas" });
  }
  // Minimal tokenless response; you can add JWT later
  return res.json(toUser(user));
});

function toUser(entity) {
  return {
    id: entity.id,
    name: entity.nombre,
    email: entity.email,
    profileImageUri: entity.profile_image_uri || null,
    location: entity.location || null,
  };
}

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`chesskel-api listening on port ${port}`);
});
