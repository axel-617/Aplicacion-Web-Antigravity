/**
 * Error operacional con código HTTP asociado para respuestas controladas de la API.
 */
class AppError extends Error {
  /**
   * @param {number} statusCode - Código de estado HTTP.
   * @param {string} message - Mensaje descriptivo del error.
   */
  constructor(statusCode, message) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}

/**
 * Traduce errores de restricciones SQLite3 a códigos HTTP adecuados (400 o 409).
 * @param {Error} err
 * @param {string} method - Método HTTP de la petición.
 * @returns {AppError|null}
 */
function mapSqliteError(err, method) {
  const message = err && err.message ? err.message : '';
  const isConstraint = err && (err.code === 'SQLITE_CONSTRAINT' || message.includes('SQLITE_CONSTRAINT'));

  if (!isConstraint) {
    return null;
  }

  if (message.includes('UNIQUE constraint failed')) {
    if (message.includes('.email')) {
      return new AppError(409, 'Ya existe un registro con ese email');
    }
    if (message.includes('categorias.nombre')) {
      return new AppError(409, 'Ya existe una categoría con ese nombre');
    }
    return new AppError(409, 'Ya existe un registro con ese valor único');
  }

  if (message.includes('FOREIGN KEY constraint failed')) {
    if (method === 'DELETE') {
      return new AppError(409, 'No se puede eliminar el recurso porque tiene incidencias asociadas');
    }
    return new AppError(400, 'La referencia especificada no existe');
  }

  if (message.includes('CHECK constraint failed') || message.includes('NOT NULL constraint failed')) {
    return new AppError(400, 'Los datos enviados no cumplen las restricciones de validación');
  }

  return new AppError(400, 'Error de integridad en los datos enviados');
}

/**
 * Middleware para rutas no encontradas dentro de la API.
 */
function notFoundHandler(req, res, next) {
  next(new AppError(404, 'Recurso o ruta no encontrada'));
}

/**
 * Middleware centralizado de manejo de errores.
 * Todas las respuestas de error devuelven el formato {"error": "mensaje"}.
 */
function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  if (err && (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400))) {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }

  const sqliteMapped = mapSqliteError(err, req.method);
  if (sqliteMapped) {
    return res.status(sqliteMapped.statusCode).json({ error: sqliteMapped.message });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[Error interno]:', err);
  }

  return res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler
};
