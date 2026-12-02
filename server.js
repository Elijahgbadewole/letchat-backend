const express = require("express");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "10mb" }));

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

let users = [];
let messages = [];
let statuses = [];
let channels = [];
let calls = [];

function makeId() {
  return crypto.randomUUID();
}

function makeToken(userId) {
  return "letchat_" + userId + "_" + crypto.randomBytes(16).toString("hex");
}

function auth(req, res, next) {
  const token = req.headers.authorization;
  if (!token) return res.status(401).json({ error: "No token" });
  const user = users.find(u => u.token === token);
  if (!user) return res.status(401).json({ error: "Invalid token" });
  req.user = user;
  next();
}

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "LetChat backend running", users: users.length, messages: messages.length });
});

app.post("/api/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: "All fields required" });
  if (users.find(u => u.email === email)) return res.status(400).json({ error: "Email already exists" });
  const user = { id: makeId(), name, email, password, avatar: "", about: "Hey there! I am using LetChat", createdAt: new Date().toISOString() };
  user.token = makeToken(user.id);
  users.push(user);
  const { password: _, ...safe } = user;
  res.json({ user: safe, token: user.token });
});

app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ error: "Invalid email or password" });
  user.token = makeToken(user.id);
  const { password: _, ...safe } = user;
  res.json({ user: safe, token: user.token });
});

app.get("/api/users", auth, (req, res) => {
  const list = users.filter(u => u.id !== req.user.id).map(u => {
    const { password, token, ...safe } = u;
    return safe;
  });
  res.json(list);
});

app.get("/api/me", auth, (req, res) => {
  const { password, token, ...safe } = req.user;
  res.json(safe);
});

app.post("/api/messages", auth, (req, res) => {
  const { to, text, type } = req.body;
  if (!to || !text) return res.status(400).json({ error: "Missing fields" });
  const msg = { id: makeId(), from: req.user.id, to, text, type: type || "text", createdAt: new Date().toISOString(), read: false };
  messages.push(msg);
  res.json(msg);
});

app.get("/api/messages/:userId", auth, (req, res) => {
  const other = req.params.userId;
  const list = messages.filter(m => (m.from === req.user.id && m.to === other) || (m.from === other && m.to === req.user.id));
  res.json(list);
});

app.get("/api/conversations", auth, (req, res) => {
  const conv = {};
  messages.forEach(m => {
    const other = m.from === req.user.id ? m.to : m.from;
    if (!conv[other] || new Date(m.createdAt) > new Date(conv[other].createdAt)) conv[other] = m;
  });
  res.json(Object.values(conv));
});

app.post("/api/status", auth, (req, res) => {
  const { text, image } = req.body;
  const s = { id: makeId(), userId: req.user.id, userName: req.user.name, text: text || "", image: image || "", createdAt: new Date().toISOString() };
  statuses.push(s);
  res.json(s);
});

app.get("/api/status", auth, (req, res) => {
  res.json(statuses);
});

app.post("/api/channels", auth, (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: "Name required" });
  const c = { id: makeId(), name, description: description || "", createdBy: req.user.id, createdAt: new Date().toISOString(), members: [req.user.id], messages: [] };
  channels.push(c);
  res.json(c);
});

app.get("/api/channels", auth, (req, res) => {
  res.json(channels);
});

app.post("/api/channels/:id/messages", auth, (req, res) => {
  const ch = channels.find(c => c.id === req.params.id);
  if (!ch) return res.status(404).json({ error: "Channel not found" });
  const msg = { id: makeId(), from: req.user.id, fromName: req.user.name, text: req.body.text, createdAt: new Date().toISOString() };
  ch.messages.push(msg);
  res.json(msg);
});

app.post("/api/calls", auth, (req, res) => {
  const { to, type } = req.body;
  const call = { id: makeId(), from: req.user.id, fromName: req.user.name, to, type: type || "voice", status: "ringing", createdAt: new Date().toISOString() };
  calls.push(call);
  res.json(call);
});

app.get("/api/calls", auth, (req, res) => {
  res.json(calls.filter(c => c.to === req.user.id || c.from === req.user.id));
});

app.listen(PORT, () => {
  console.log("LetChat running on port " + PORT);
});￼Enter
