import { readUsers, writeUsers } from "./db.js";

export function createUser({ nombre, email, passwordHash }) {
  const data = readUsers();
  if (data.items.find((u) => u.email === email)) {
    const err = new Error("UNIQUE email");
    throw err;
  }
  const id = ++data.seq;
  const entity = {
    id,
    nombre,
    email,
    password_hash: passwordHash,
    created_at: Date.now(),
    profile_image_uri: null,
    location: null,
  };
  data.items.push(entity);
  writeUsers(data);
  return entity;
}

export function getUserById(id) {
  const data = readUsers();
  return data.items.find((u) => u.id === Number(id)) || null;
}

export function getUserByEmail(email) {
  const data = readUsers();
  return data.items.find((u) => u.email === email) || null;
}

export function updateUserProfile(
  id,
  { profileImageUri = null, location = null }
) {
  const data = readUsers();
  const idx = data.items.findIndex((u) => u.id === Number(id));
  if (idx === -1) return null;
  const u = data.items[idx];
  u.profile_image_uri = profileImageUri ?? null;
  u.location = location ?? null;
  data.items[idx] = u;
  writeUsers(data);
  return u;
}
