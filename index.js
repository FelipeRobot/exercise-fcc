require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid'); // Para generar IDs únicos

const app = express();

// Basic Configuration
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Base de datos en memoria
let users = [];
let exercises = [];

// Helper function para validar fechas
function isValidDate(dateString) {
  if (!dateString) return true; // fecha opcional
  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
}

// Helper function para formatear fechas
function formatDate(date) {
  return new Date(date).toDateString();
}

// Página principal
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html');
});

// 1. Crear un nuevo usuario
app.post('/api/users', (req, res) => {
  const { username } = req.body;
  
  if (!username) {
    return res.json({ error: 'Username is required' });
  }
  
  const newUser = {
    _id: uuidv4().slice(0, 24), // Simular ObjectId de MongoDB
    username: username
  };
  
  users.push(newUser);
  
  res.json({
    username: newUser.username,
    _id: newUser._id
  });
});

// 2. Obtener lista de todos los usuarios
app.get('/api/users', (req, res) => {
  const userList = users.map(user => ({
    _id: user._id,
    username: user.username
  }));
  
  res.json(userList);
});

// 3. Agregar ejercicios
app.post('/api/users/:_id/exercises', (req, res) => {
  const { _id } = req.params;
  const { description, duration, date } = req.body;
  
  // Validar que el usuario existe
  const user = users.find(u => u._id === _id);
  if (!user) {
    return res.json({ error: 'User not found' });
  }
  
  // Validar campos requeridos
  if (!description || !duration) {
    return res.json({ error: 'Description and duration are required' });
  }
  
  // Validar duración
  const durationNum = parseInt(duration);
  if (isNaN(durationNum) || durationNum <= 0) {
    return res.json({ error: 'Duration must be a positive number' });
  }
  
  // Manejar fecha (usar fecha actual si no se proporciona)
  let exerciseDate;
  if (date) {
    if (!isValidDate(date)) {
      return res.json({ error: 'Invalid date format' });
    }
    exerciseDate = new Date(date);
  } else {
    exerciseDate = new Date();
  }
  
  const newExercise = {
    userId: _id,
    description: description,
    duration: durationNum,
    date: exerciseDate
  };
  
  exercises.push(newExercise);
  
  res.json({
    _id: user._id,
    username: user.username,
    description: newExercise.description,
    duration: newExercise.duration,
    date: formatDate(newExercise.date)
  });
});

// 4. Obtener logs de ejercicios de un usuario
app.get('/api/users/:_id/logs', (req, res) => {
  const { _id } = req.params;
  const { from, to, limit } = req.query;
  
  // Validar que el usuario existe
  const user = users.find(u => u._id === _id);
  if (!user) {
    return res.json({ error: 'User not found' });
  }
  
  // Obtener ejercicios del usuario
  let userExercises = exercises.filter(ex => ex.userId === _id);
  
  // Filtrar por fecha 'from'
  if (from) {
    const fromDate = new Date(from);
    if (isValidDate(from)) {
      userExercises = userExercises.filter(ex => ex.date >= fromDate);
    }
  }
  
  // Filtrar por fecha 'to'
  if (to) {
    const toDate = new Date(to);
    if (isValidDate(to)) {
      userExercises = userExercises.filter(ex => ex.date <= toDate);
    }
  }
  
  // Aplicar límite
  if (limit) {
    const limitNum = parseInt(limit);
    if (!isNaN(limitNum) && limitNum > 0) {
      userExercises = userExercises.slice(0, limitNum);
    }
  }
  
  // Formatear respuesta
  const log = userExercises.map(ex => ({
    description: ex.description,
    duration: ex.duration,
    date: formatDate(ex.date)
  }));
  
  res.json({
    _id: user._id,
    username: user.username,
    count: log.length,
    log: log
  });
});

// Iniciar servidor
const listener = app.listen(port, () => {
  console.log('Your app is listening on port ' + listener.address().port);
});