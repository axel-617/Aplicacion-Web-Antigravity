const db = require('../config/db');
const { AppError } = require('../middlewares/errorHandler');
const {
  ensureJsonObject,
  requireNonEmptyString,
  requireValidEmail
} = require('./validation');

/**
 * Valida y normaliza el cuerpo de la petición para crear o actualizar un técnico.
 * @param {object} body
 * @returns {{ nombre: string, email: string, especialidad: string }}
 */
function validateTecnicoBody(body) {
  ensureJsonObject(body);

  return {
    nombre: requireNonEmptyString(body.nombre, 'nombre'),
    email: requireValidEmail(body.email),
    especialidad: requireNonEmptyString(body.especialidad, 'especialidad')
  };
}

/**
 * Lista todos los técnicos ordenados por ID.
 * @returns {Promise<Array<object>>}
 */
async function list() {
  return db('tecnicos')
    .select('id', 'nombre', 'email', 'especialidad')
    .orderBy('id', 'asc');
}

/**
 * Obtiene un técnico por su ID o lanza AppError(404).
 * @param {number} id
 * @returns {Promise<object>}
 */
async function getById(id) {
  const tecnico = await db('tecnicos')
    .select('id', 'nombre', 'email', 'especialidad')
    .where({ id })
    .first();

  if (!tecnico) {
    throw new AppError(404, 'Técnico no encontrado');
  }

  return tecnico;
}

/**
 * Crea un nuevo técnico validando datos y unicidad del email.
 * @param {object} body
 * @returns {Promise<object>}
 */
async function create(body) {
  const data = validateTecnicoBody(body);

  const existente = await db('tecnicos').where({ email: data.email }).first();
  if (existente) {
    throw new AppError(409, 'Ya existe un técnico con ese email');
  }

  const [id] = await db('tecnicos').insert(data);
  return getById(id);
}

/**
 * Actualiza los datos obligatorios de un técnico existente.
 * @param {number} id
 * @param {object} body
 * @returns {Promise<object>}
 */
async function update(id, body) {
  await getById(id);
  const data = validateTecnicoBody(body);

  const duplicado = await db('tecnicos')
    .where({ email: data.email })
    .whereNot({ id })
    .first();

  if (duplicado) {
    throw new AppError(409, 'Ya existe otro técnico con ese email');
  }

  await db('tecnicos').where({ id }).update(data);
  return getById(id);
}

/**
 * Elimina un técnico por su ID. Si tiene incidencias asociadas, SQLite ON DELETE RESTRICT
 * provoca un error SQLITE_CONSTRAINT traducido a 409 por errorHandler.js.
 * @param {number} id
 * @returns {Promise<void>}
 */
async function remove(id) {
  await getById(id);
  await db('tecnicos').where({ id }).del();
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove
};
