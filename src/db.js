import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, "..", "data");
const usersFile = path.join(dataDir, "users.json");

function ensureStorage() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(usersFile)) {
    fs.writeFileSync(
      usersFile,
      JSON.stringify({ seq: 0, items: [] }, null, 2),
      {
        encoding: "utf-8",
      }
    );
  }
  // Ensure uploads dir
  const uploadsDir = path.join(__dirname, "..", "uploads");
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
}

export function readUsers() {
  ensureStorage();
  const raw = fs.readFileSync(usersFile, "utf-8");
  return JSON.parse(raw);
}

export function writeUsers(data) {
  ensureStorage();
  fs.writeFileSync(usersFile, JSON.stringify(data, null, 2), {
    encoding: "utf-8",
  });
}

export const paths = { dataDir, usersFile };
