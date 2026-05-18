const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcrypt');
const { Pelicula, Usuario } = require('./models');

const app = express();

// Conexión a MongoDB
mongoose.connect('mongodb://localhost:27017/repositorio_peliculas')
  .then(() => console.log('Conectado a MongoDB'))
  .catch(err => console.log('Error:', err));

// Configuración
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(session({
  secret: 'clave_secreta',
  resave: false,
  saveUninitialized: false
}));

// Middleware para pasar el usuario a todas las vistas
app.use((req, res, next) => {
  res.locals.usuario = req.session.usuario || null;
  next();
});

// Rutas
app.get('/', async (req, res) => {
  const busqueda = req.query.q || '';
  const filtro = busqueda
    ? { $or: [
        { nombre: { $regex: busqueda, $options: 'i' } },
        { director: { $regex: busqueda, $options: 'i' } },
        { actores: { $regex: busqueda, $options: 'i' } }
      ]}
    : {};
  const peliculas = await Pelicula.find(filtro).populate('usuario');
  res.render('index', { peliculas, busqueda });
});

app.get('/registro', (req, res) => res.render('registro'));
app.post('/registro', async (req, res) => {
  const { nombre, password } = req.body;
  const hash = await bcrypt.hash(password, 10);
  await Usuario.create({ nombre, password: hash });
  res.redirect('/login');
});

app.get('/login', (req, res) => res.render('login'));
app.post('/login', async (req, res) => {
  const { nombre, password } = req.body;
  const usuario = await Usuario.findOne({ nombre });
  if (!usuario || !await bcrypt.compare(password, usuario.password)) {
    return res.send('Usuario o contraseña incorrectos');
  }
  req.session.usuario = usuario;
  res.redirect('/');
});

app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

app.get('/agregar', (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');
  res.render('agregar');
});
app.post('/agregar', async (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');
  const { nombre, anio, director, actores } = req.body;
  await Pelicula.create({ nombre, anio, director, actores, usuario: req.session.usuario._id });
  res.redirect('/');
});

app.get('/editar/:id', async (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');
  const pelicula = await Pelicula.findById(req.params.id);
  if (pelicula.usuario.toString() !== req.session.usuario._id.toString()) return res.send('No autorizado');
  res.render('editar', { pelicula });
});
app.post('/editar/:id', async (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');
  const pelicula = await Pelicula.findById(req.params.id);
  if (pelicula.usuario.toString() !== req.session.usuario._id.toString()) return res.send('No autorizado');
  await Pelicula.findByIdAndUpdate(req.params.id, req.body);
  res.redirect('/');
});

app.post('/borrar/:id', async (req, res) => {
  if (!req.session.usuario) return res.redirect('/login');
  const pelicula = await Pelicula.findById(req.params.id);
  const esAdmin = req.session.usuario.esAdmin;
  const esDuenio = pelicula.usuario.toString() === req.session.usuario._id.toString();
  if (!esAdmin && !esDuenio) return res.send('No autorizado');
  await Pelicula.findByIdAndDelete(req.params.id);
  res.redirect('/');
});

app.listen(3000, '0.0.0.0', () => console.log('Servidor en http://localhost:3000'));