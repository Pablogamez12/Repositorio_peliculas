const mongoose = require('mongoose');

const peliculaSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  anio: { type: Number, required: true },
  director: { type: String, required: true },
  actores: { type: String, required: true },
  usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' }
});

const usuarioSchema = new mongoose.Schema({
  nombre: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  esAdmin: { type: Boolean, default: false }
});

const Pelicula = mongoose.model('Pelicula', peliculaSchema);
const Usuario = mongoose.model('Usuario', usuarioSchema);

module.exports = { Pelicula, Usuario };