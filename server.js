const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

let users = [];
let messages = [];

app.get('/', (req, res) => {
  res.send('Let Chat Backend is running!');
});

app.post('/register', (req, res) => {
  const { name, phone, password } = req.body;
  users.push({ name, phone, password });
  res.json({ success: true, message: 'Account created!' });
});

io.on('connection', (socket) => {
  console.log('User connected');
  socket.emit('all_messages', messages);
  socket.on('send_message', (msg) => {
    messages.push(msg);
    io.emit('receive_message', msg);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Server running on ' + PORT));
