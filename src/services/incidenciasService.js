const db = require('../config/db');
const { AppError } = require('../middlewares/errorHandler');
const {
  ensureJsonObject,
  requireNonEmptyString,
  requirePositiveInt,
  parseOptionalPositiveInt
} = require('./validation');

const ESTADOS_PERMITIDOS = ['Abierta', 'En proceso', 'Cerrada'];
const PRIORIDADES_PERMITIDAS = ['Baja', 'Media', 'Alta'];

/**
 * Construye la consulta base con JOIN hacia usuarios, tecnicos (LEFT JOIN) y categorias.
 */
function baseIncidenciasQuery() {
  return db('incidencias')
    .innerJoin('usuarios', 'incidencias.id_usuario', 'usuarios.id')
    .leftJoin('tecnicos', 'incidencias.id_tecnico', 'tecnicos.id')
    .innerJoin('categorias', 'incidencias.id_categoria', 'categorias.id')
    .select(
      'incidencias.id',
      'incidencias.titulo',
      'incidencias.descripcion',
      'incidencias.fecha_creacion',
      'incidencias.estado',
      'incidencias.prioridad',
      'incidencias.id_usuario',
      'usuarios.nombre as usuario_nombre',
      'incidencias.id_tecnico',
      'tecnicos.nombre as tecnico_nombre',
      'incidencias.id_categoria',
      'categorias.nombre as categoria_nombre'
    );
}

/**
 * Valida que un valor pertenezca a una lista de valores permitidos.
 * @param {unknown} value
 * @param {string[]} allowed
 * @param {string} fieldName
 * @returns {string}
 */
function validateEnumValue(value, allowed, fieldName) {
  const normalized = typeof value === 'string' ? value.trim() : '';
  if (!allowed.includes(normalized)) {
    throw new AppError(
      400,
      `El campo ${fieldName} debe ser uno de los siguientes valores: ${allowed.join(', ')}`
    );
  }
  return normalized;
}

/**
 * Valida el cuerpo de la petición para crear o actualizar una incidencia.
 * @param {object} body
 * @param {{ defaultEstado: string, defaultPrioridad: string }} defaults
 */
function validateIncidenciaBody(body, defaults) {
  ensureJsonObject(body);

  const titulo = requireNonEmptyString(body.titulo, 'titulo');
  const descripcion = requireNonEmptyString(body.descripcion, 'descripcion');
  const id_usuario = requirePositiveInt(body.id_usuario, 'id_usuario');
  const id_categoria = requirePositiveInt(body.id_categoria, 'id_categoria');
  const id_tecnico = parseOptionalPositiveInt(body.id_tecnico, 'id_tecnico');

  const estado =
    body.estado === undefined
      ? defaults.defaultEstado
      : validateEnumValue(body.estado, ESTADOS_PERMITIDOS, 'estado');

  const prioridad =
    body.prioridad === undefined
      ? defaults.defaultPrioridad
      : validateEnumValue(body.prioridad, PRIORIDADES_PERMITIDAS, 'prioridad');

  return {
    titulo,
    descripcion,
    estado,
    prioridad,
    id_usuario,
    id_tecnico,
    id_categoria
  };
}

/**
 * Verifica que las claves foráneas indicadas existan en la base de datos.
 * Lanza AppError(400) si alguna referencia no existe.
 */
async function validateForeignKeysExist({ id_usuario, id_tecnico, id_categoria }) {
  const usuario = await db('usuarios').where({ id: id_usuario }).first();
  if (!usuario) {
    throw new AppError(400, 'El usuario especificado no existe');
  }

  const categoria = await db('categorias').where({ id: id_categoria }).first();
  if (!categoria) {
    throw new AppError(400, 'La categoría especificada no existe');
  }

  if (id_tecnico !== null) {
    const tecnico = await db('tecnicos').where({ id: id_tecnico }).first();
    if (!tecnico) {
      throw new AppError(400, 'El técnico especificado no existe');
    }
  }
}

/**
 * Lista las incidencias con nombres relacionados vía JOIN y filtros por query params.
 * @param {object} [query={}]
 * @returns {Promise<Array<object>>}
 */
async function list(query = {}) {
  const builder = baseIncidenciasQuery();

  if (query.estado !== undefined && String(query.estado).trim() !== '') {
    const estado = validateEnumValue(query.estado, ESTADOS_PERMITIDOS, 'estado');
    builder.where('incidencias.estado', estado);
  }

  if (query.prioridad !== undefined && String(query.prioridad).trim() !== '') {
    const prioridad = validateEnumValue(query.prioridad, PRIORIDADES_PERMITIDAS, 'prioridad');
    builder.where('incidencias.prioridad', prioridad);
  }

  if (query.id_usuario !== undefined && String(query.id_usuario).trim() !== '') {
    const idUsuario = requirePositiveInt(query.id_usuario, 'id_usuario');
    builder.where('incidencias.id_usuario', idUsuario);
  }

  if (query.id_categoria !== undefined && String(query.id_categoria).trim() !== '') {
    const idCategoria = requirePositiveInt(query.id_categoria, 'id_categoria');
    builder.where('incidencias.id_categoria', idCategoria);
  }

  if (query.id_tecnico !== undefined && String(query.id_tecnico).trim() !== '') {
    const rawTecnico = String(query.id_tecnico).trim();
    if (rawTecnico === 'null' || rawTecnico === 'sin_asignar') {
      builder.whereNull('incidencias.id_tecnico');
    } else {
      const idTecnico = requirePositiveInt(rawTecnico, 'id_tecnico');
      builder.where('incidencias.id_tecnico', idTecnico);
    }
  }

  return builder.orderBy('incidencias.id', 'asc');
}

/**
 * Obtiene una incidencia con sus nombres relacionados o lanza AppError(404).
 * @param {number} id
 * @returns {Promise<object>}
 */
async function getById(id) {
  const incidencia = await baseIncidenciasQuery().where('incidencias.id', id).first();

  if (!incidencia) {
    throw new AppError(404, 'Incidencia no encontrada');
  }

  return incidencia;
}

/**
 * Crea una nueva incidencia validando campos, enums y existencia de FKs.
 * @param {object} body
 * @returns {Promise<object>}
 */
async function create(body) {
  const data = validateIncidenciaBody(body, {
    defaultEstado: 'Abierta',
    defaultPrioridad: 'Media'
  });

  await validateForeignKeysExist(data);

  const [id] = await db('incidencias').insert(data);
  return getById(id);
}

/**
 * Actualiza una incidencia existente permitiendo dejar id_tecnico en blanco/null.
 * @param {number} id
 * @param {object} body
 * @returns {Promise<object>}
 */
async function update(id, body) {
  const existing = await getById(id);

  const data = validateIncidenciaBody(body, {
    defaultEstado: existing.estado,
    defaultPrioridad: existing.prioridad
  });

  await validateForeignKeysExist(data);

  await db('incidencias').where({ id }).update(data);
  return getById(id);
}

/**
 * Elimina una incidencia por su ID.
 * @param {number} id
 * @returns {Promise<void>}
 */
async function remove(id) {
  await getById(id);
  await db('incidencias').where({ id }).del();
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove
};
