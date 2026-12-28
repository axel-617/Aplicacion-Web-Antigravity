const { AppError } = require('./errorHandler');

const POSITIVE_INT_REGEX = /^[1-9]\d*$/;

/**
 * Valida que un parámetro de ruta sea un número entero positivo.
 * @param {string} [paramName='id'] - Nombre del parámetro en req.params.
 */
function validateIdParam(paramName = 'id') {
  return (req, _res, next) => {
    const rawValue = req.params[paramName];

    if (typeof rawValue !== 'string' || !POSITIVE_INT_REGEX.test(rawValue)) {
      return next(new AppError(400, `El parámetro '${paramName}' debe ser un número entero positivo`));
    }

    req.params[paramName] = Number(rawValue);
    return next();
  };
}

module.exports = {
  validateIdParam
};
