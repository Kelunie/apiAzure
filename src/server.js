import express from "express";
import morgan from "morgan";
import cors from "cors";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import {
  createUser,
  getUserById,
  getUserByEmail,
  updateUserProfile,
} from "./users.repo.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// Serve static files (images)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Multer config for image upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(__dirname, "uploads");
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const userId = req.query.userId || "unknown";
    const uploadsDir = path.join(__dirname, "uploads");
    // Ensure directory exists
    if (!fs.existsSync(uploadsDir))
      fs.mkdirSync(uploadsDir, { recursive: true });
    // Delete existing images for this user
    try {
      const files = fs.readdirSync(uploadsDir);
      files.forEach((f) => {
        if (f.startsWith(`${userId}.`)) {
          fs.unlinkSync(path.join(uploadsDir, f));
          console.log(`Deleted old image: ${f}`);
        }
      });
    } catch (e) {
      console.log("Error deleting old images:", e);
    }
    cb(null, `${userId}${path.extname(file.originalname)}`);
  },
});
const upload = multer({ storage });

app.get("/health", (req, res) => {
  res.json({ ok: true, service: "chesskel-api" });
});

// Upload image
app.post("/upload/image", upload.single("image"), (req, res) => {
  console.log("Upload request received");
  console.log("File:", req.file);
  console.log("Body:", req.body);
  const userId = req.query.userId;
  if (!userId) {
    return res.status(400).json({ error: "userId query param required" });
  }
  if (!req.file) {
    console.log("No file received");
    return res.status(400).json({ error: "No image file provided" });
  }
  const imageUrl = `https://${req.get("host")}/uploads/${req.file.filename}`;
  console.log("Image uploaded to:", imageUrl);
  res.json({ imageUrl });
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
  const {
    profileImageUrl = null,
    location = null,
    nombre,
    passwordHash,
  } = req.body || {};

  const existing = getUserByEmail(email);
  if (existing) {
    const updated = updateUserProfile(existing.id, {
      profileImageUrl,
      location,
    });
    return res.json(toUser(updated)); // 200 OK
  }

  // Not existing: create then update
  if (!passwordHash) {
    return res
      .status(400)
      .json({ error: "passwordHash requerido para crear usuario" });
  }
  try {
    const newUser = createUser({
      nombre: nombre || email.split("@")[0],
      email,
      passwordHash,
    });
    const applied = updateUserProfile(newUser.id, {
      profileImageUrl,
      location,
    });
    return res.status(201).json(toUser(applied)); // 201 Created
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) {
      // Race: someone created it concurrently
      const found = getUserByEmail(email);
      if (!found)
        return res.status(500).json({ error: "Error creando usuario" });
      const applied = updateUserProfile(found.id, {
        profileImageUrl,
        location,
      });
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
  if (!user) {
    console.log(`Login failed: user ${email} not found`);
    return res.status(401).json({ error: "Credenciales inválidas" });
  }
  if (user.password_hash !== passwordHash) {
    console.log(`Login failed: hash mismatch for ${email}`);
    return res.status(401).json({ error: "Credenciales inválidas" });
  }
  // Minimal tokenless response; you can add JWT later
  console.log(`Login success for ${email}`);
  return res.json(toUser(user));
});

function toUser(entity) {
  return {
    id: entity.id,
    name: entity.nombre,
    email: entity.email,
    profileImageUrl: entity.profile_image_url || null,
    location: entity.location || null,
  };
}

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`chesskel-api listening on port ${port}`);
});
