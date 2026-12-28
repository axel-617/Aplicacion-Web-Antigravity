const db = require('../config/db');
const { AppError } = require('../middlewares/errorHandler');
const {
  ensureJsonObject,
  requireNonEmptyString,
  parseOptionalString
} = require('./validation');

/**
 * Valida y normaliza el cuerpo de la petición para crear o actualizar una categoría.
 * Permite dejar descripcion en blanco/nulo o con texto.
 * @param {object} body
 * @returns {{ nombre: string, descripcion: string|null }}
 */
function validateCategoriaBody(body) {
  ensureJsonObject(body);

  return {
    nombre: requireNonEmptyString(body.nombre, 'nombre'),
    descripcion: parseOptionalString(body.descripcion, 'descripcion')
  };
}

/**
 * Lista todas las categorías ordenadas por ID.
 * @returns {Promise<Array<object>>}
 */
async function list() {
  return db('categorias')
    .select('id', 'nombre', 'descripcion')
    .orderBy('id', 'asc');
}

/**
 * Obtiene una categoría por su ID o lanza AppError(404).
 * @param {number} id
 * @returns {Promise<object>}
 */
async function getById(id) {
  const categoria = await db('categorias')
    .select('id', 'nombre', 'descripcion')
    .where({ id })
    .first();

  if (!categoria) {
    throw new AppError(404, 'Categoría no encontrada');
  }

  return categoria;
}

/**
 * Crea una nueva categoría validando datos y unicidad del nombre.
 * @param {object} body
 * @returns {Promise<object>}
 */
async function create(body) {
  const data = validateCategoriaBody(body);

  const existente = await db('categorias').where({ nombre: data.nombre }).first();
  if (existente) {
    throw new AppError(409, 'Ya existe una categoría con ese nombre');
  }

  const [id] = await db('categorias').insert(data);
  return getById(id);
}

/**
 * Actualiza una categoría existente permitiendo dejar descripcion vacía/nula.
 * @param {number} id
 * @param {object} body
 * @returns {Promise<object>}
 */
async function update(id, body) {
  await getById(id);
  const data = validateCategoriaBody(body);

  const duplicado = await db('categorias')
    .where({ nombre: data.nombre })
    .whereNot({ id })
    .first();

  if (duplicado) {
    throw new AppError(409, 'Ya existe otra categoría con ese nombre');
  }

  await db('categorias').where({ id }).update(data);
  return getById(id);
}

/**
 * Elimina una categoría por su ID. Si tiene incidencias asociadas, SQLite ON DELETE RESTRICT
 * provoca un error SQLITE_CONSTRAINT traducido a 409 por errorHandler.js.
 * @param {number} id
 * @returns {Promise<void>}
 */
async function remove(id) {
  await getById(id);
  await db('categorias').where({ id }).del();
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove
};
