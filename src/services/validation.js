const { AppError } = require('../middlewares/errorHandler');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const POSITIVE_INT_REGEX = /^[1-9]\d*$/;

/**
 * Valida que el cuerpo de la petición sea un objeto JSON plano.
 * @param {unknown} body
 * @returns {object}
 */
function ensureJsonObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'El cuerpo de la petición debe ser un objeto JSON válido');
  }
  return body;
}

/**
 * Valida que un campo sea una cadena no vacía tras aplicar trim.
 * @param {unknown} value
 * @param {string} fieldName
 * @returns {string}
 */
function requireNonEmptyString(value, fieldName) {
  const normalized = typeof value === 'string' ? value.trim() : '';
  if (!normalized) {
    throw new AppError(400, `El campo ${fieldName} es obligatorio`);
  }
  return normalized;
}

/**
 * Valida un campo de tipo email obligatorio.
 * @param {unknown} value
 * @returns {string}
 */
function requireValidEmail(value) {
  const email = requireNonEmptyString(value, 'email').toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new AppError(400, 'El formato del email no es válido');
  }
  return email;
}

/**
 * Normaliza un campo de texto optativo; devuelve null si llega vacío o nulo.
 * @param {unknown} value
 * @param {string} fieldName
 * @returns {string|null}
 */
function parseOptionalString(value, fieldName) {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string') {
    throw new AppError(400, `El campo ${fieldName} debe ser una cadena de texto`);
  }
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * Valida un identificador entero positivo obligatorio (en body).
 * @param {unknown} value
 * @param {string} fieldName
 * @returns {number}
 */
function requirePositiveInt(value, fieldName) {
  if (typeof value === 'number') {
    if (Number.isInteger(value) && value > 0) {
      return value;
    }
    throw new AppError(400, `El campo ${fieldName} debe ser un número entero positivo`);
  }

  if (typeof value === 'string' && POSITIVE_INT_REGEX.test(value.trim())) {
    return Number(value.trim());
  }

  throw new AppError(400, `El campo ${fieldName} es obligatorio y debe ser un número entero positivo`);
}

/**
 * Valida un identificador entero positivo optativo; devuelve null si llega vacío/nulo.
 * @param {unknown} value
 * @param {string} fieldName
 * @returns {number|null}
 */
function parseOptionalPositiveInt(value, fieldName) {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return null;
  }
  return requirePositiveInt(value, fieldName);
}

module.exports = {
  ensureJsonObject,
  requireNonEmptyString,
  requireValidEmail,
  parseOptionalString,
  requirePositiveInt,
  parseOptionalPositiveInt
};
