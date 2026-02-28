import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("writing_lab.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    pin TEXT,
    group_id INTEGER,
    FOREIGN KEY(group_id) REFERENCES groups(id),
    UNIQUE(name, group_id)
  );

  CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    password TEXT,
    group_id INTEGER,
    FOREIGN KEY(group_id) REFERENCES groups(id)
  );

  CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mode TEXT,
    topic TEXT,
    is_active BOOLEAN DEFAULT 0,
    group_id INTEGER,
    FOREIGN KEY(group_id) REFERENCES groups(id)
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    mode TEXT,
    prompt TEXT,
    brainstorm TEXT,
    organizer TEXT,
    writing TEXT,
    feedback TEXT,
    step TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Seed initial data
const seedData = () => {
  // Seed Groups
  const groups = ["4M", "4T", "4A"];
  const insertGroup = db.prepare("INSERT OR IGNORE INTO groups (name) VALUES (?)");
  groups.forEach(g => insertGroup.run(g));

  const group4M = db.prepare("SELECT id FROM groups WHERE name = '4M'").get() as { id: number };
  const group4T = db.prepare("SELECT id FROM groups WHERE name = '4T'").get() as { id: number };
  const group4A = db.prepare("SELECT id FROM groups WHERE name = '4A'").get() as { id: number };

  // Seed Students for 4M
  const students = [
    { name: "Addilynn", pin: "4821" },
    { name: "Avery", pin: "9035" },
    { name: "Connor", pin: "5309" },
    { name: "Deepvansh", pin: "2841" },
    { name: "Emelia", pin: "6194" },
    { name: "Emerson", pin: "3378" },
    { name: "Grayson B.", pin: "8250" },
    { name: "Grayson R.", pin: "5102" },
    { name: "Jacob", pin: "4412" },
    { name: "Jordyn", pin: "7523" },
    { name: "Katie", pin: "1089" },
    { name: "Khloe", pin: "1762" },
    { name: "Marissa", pin: "5567" },
    { name: "Paige", pin: "2914" },
    { name: "Sawyer", pin: "6680" },
    { name: "Thea", pin: "3145" },
    { name: "Tina", pin: "8821" },
    { name: "Tinley", pin: "4072" },
    { name: "Warren", pin: "9356" },
    { name: "Wyatt", pin: "1298" }
  ];

  const userCount = db.prepare("SELECT COUNT(*) as count FROM users WHERE group_id = ?").get(group4M.id) as { count: number };
  if (userCount.count === 0) {
    const insertUser = db.prepare("INSERT INTO users (name, pin, group_id) VALUES (?, ?, ?)");
    students.forEach(s => insertUser.run(s.name, s.pin, group4M.id));
  }

  // Seed Teachers
  const teachers = [
    { name: "Mr. Murray", password: "1996", group_id: group4M.id },
    { name: "Ms. Taylor", password: "2026", group_id: group4T.id },
    { name: "Mrs. Anderson", password: "1111", group_id: group4A.id }
  ];

  const teacherCount = db.prepare("SELECT COUNT(*) as count FROM teachers").get() as { count: number };
  if (teacherCount.count === 0) {
    const insertTeacher = db.prepare("INSERT INTO teachers (name, password, group_id) VALUES (?, ?, ?)");
    teachers.forEach(t => insertTeacher.run(t.name, t.password, t.group_id));
  }
};

seedData();

async function startServer() {
  const app = express();
  app.use(express.json());

  // API Routes
  app.get("/api/groups", (req, res) => {
    const groups = db.prepare("SELECT * FROM groups").all();
    res.json(groups);
  });

  app.get("/api/students", (req, res) => {
    const { group_id } = req.query;
    let students;
    if (group_id) {
      students = db.prepare("SELECT id, name FROM users WHERE group_id = ?").all(group_id);
    } else {
      students = db.prepare("SELECT id, name FROM users").all();
    }
    res.json(students);
  });

  app.post("/api/login", (req, res) => {
    const { name, pin, group_id } = req.body;
    const user = db.prepare("SELECT id, name, group_id FROM users WHERE name = ? AND pin = ? AND group_id = ?").get(name, pin, group_id) as { id: number, name: string, group_id: number } | undefined;
    if (user) {
      res.json({ success: true, user });
    } else {
      res.status(401).json({ success: false, message: "Invalid name or PIN" });
    }
  });

  app.post("/api/teacher/login", (req, res) => {
    const { password } = req.body;
    const teacher = db.prepare("SELECT * FROM teachers WHERE password = ?").get(password) as { id: number, name: string, group_id: number } | undefined;
    if (teacher) {
      res.json({ success: true, teacher: { id: teacher.id, name: teacher.name, group_id: teacher.group_id } });
    } else {
      res.json({ success: false });
    }
  });

  app.get("/api/assignment", (req, res) => {
    const { group_id } = req.query;
    const assignment = db.prepare("SELECT * FROM assignments WHERE group_id = ? ORDER BY id DESC LIMIT 1").get(group_id);
    res.json(assignment || { is_active: 0 });
  });

  app.post("/api/assignment", (req, res) => {
    const { mode, topic, is_active, group_id } = req.body;
    db.prepare("DELETE FROM assignments WHERE group_id = ?").run(group_id);
    db.prepare("INSERT INTO assignments (mode, topic, is_active, group_id) VALUES (?, ?, ?, ?)").run(mode, topic, is_active ? 1 : 0, group_id);
    res.json({ success: true });
  });

  app.get("/api/projects/:userId", (req, res) => {
    const projects = db.prepare("SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC").all(req.params.userId);
    res.json(projects.map((p: any) => ({
      ...p,
      brainstorm: JSON.parse(p.brainstorm || "[]"),
      organizer: JSON.parse(p.organizer || "{}"),
      feedback: JSON.parse(p.feedback || "null")
    })));
  });

  app.post("/api/projects", (req, res) => {
    const { id, user_id, mode, prompt, brainstorm, organizer, writing, feedback, step } = req.body;
    
    if (id) {
      // Update existing
      db.prepare(`
        UPDATE projects 
        SET mode = ?, prompt = ?, brainstorm = ?, organizer = ?, writing = ?, feedback = ?, step = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
      `).run(mode, prompt, JSON.stringify(brainstorm), JSON.stringify(organizer), writing, JSON.stringify(feedback), step, id, user_id);
      res.json({ success: true, id });
    } else {
      // Create new
      const result = db.prepare(`
        INSERT INTO projects (user_id, mode, prompt, brainstorm, organizer, writing, feedback, step)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(user_id, mode, prompt, JSON.stringify(brainstorm), JSON.stringify(organizer), writing, JSON.stringify(feedback), step);
      res.json({ success: true, id: result.lastInsertRowid });
    }
  });

  app.delete("/api/projects/:id", (req, res) => {
    db.prepare("DELETE FROM projects WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/teacher/all-projects", (req, res) => {
    const { group_id } = req.query;
    const projects = db.prepare(`
      SELECT p.*, u.name as student_name 
      FROM projects p 
      JOIN users u ON p.user_id = u.id 
      WHERE u.group_id = ?
      ORDER BY p.updated_at DESC
    `).all(group_id);
    res.json(projects.map((p: any) => ({
      ...p,
      brainstorm: JSON.parse(p.brainstorm || "[]"),
      organizer: JSON.parse(p.organizer || "{}"),
      feedback: JSON.parse(p.feedback || "null")
    })));
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
