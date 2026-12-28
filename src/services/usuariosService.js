const db = require('../config/db');
const { AppError } = require('../middlewares/errorHandler');
const {
  ensureJsonObject,
  requireNonEmptyString,
  requireValidEmail
} = require('./validation');

/**
 * Valida y normaliza el cuerpo de la petición para crear o actualizar un usuario.
 * @param {object} body
 * @returns {{ nombre: string, email: string, departamento: string }}
 */
function validateUsuarioBody(body) {
  ensureJsonObject(body);

  return {
    nombre: requireNonEmptyString(body.nombre, 'nombre'),
    email: requireValidEmail(body.email),
    departamento: requireNonEmptyString(body.departamento, 'departamento')
  };
}

/**
 * Lista todos los usuarios ordenados por ID.
 * @returns {Promise<Array<object>>}
 */
async function list() {
  return db('usuarios')
    .select('id', 'nombre', 'email', 'departamento')
    .orderBy('id', 'asc');
}

/**
 * Obtiene un usuario por su ID o lanza AppError(404).
 * @param {number} id
 * @returns {Promise<object>}
 */
async function getById(id) {
  const usuario = await db('usuarios')
    .select('id', 'nombre', 'email', 'departamento')
    .where({ id })
    .first();

  if (!usuario) {
    throw new AppError(404, 'Usuario no encontrado');
  }

  return usuario;
}

/**
 * Crea un nuevo usuario validando datos y unicidad del email.
 * @param {object} body
 * @returns {Promise<object>}
 */
async function create(body) {
  const data = validateUsuarioBody(body);

  const existente = await db('usuarios').where({ email: data.email }).first();
  if (existente) {
    throw new AppError(409, 'Ya existe un usuario con ese email');
  }

  const [id] = await db('usuarios').insert(data);
  return getById(id);
}

/**
 * Actualiza los datos obligatorios de un usuario existente.
 * @param {number} id
 * @param {object} body
 * @returns {Promise<object>}
 */
async function update(id, body) {
  await getById(id);
  const data = validateUsuarioBody(body);

  const duplicado = await db('usuarios')
    .where({ email: data.email })
    .whereNot({ id })
    .first();

  if (duplicado) {
    throw new AppError(409, 'Ya existe otro usuario con ese email');
  }

  await db('usuarios').where({ id }).update(data);
  return getById(id);
}

/**
 * Elimina un usuario por su ID. Si tiene incidencias asociadas, SQLite ON DELETE RESTRICT
 * provoca un error SQLITE_CONSTRAINT traducido a 409 por errorHandler.js.
 * @param {number} id
 * @returns {Promise<void>}
 */
async function remove(id) {
  await getById(id);
  await db('usuarios').where({ id }).del();
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove
};
