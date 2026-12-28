const incidenciasService = require('../services/incidenciasService');

/**
 * GET /api/v1/incidencias
 */
async function list(req, res, next) {
  try {
    const incidencias = await incidenciasService.list(req.query);
    res.status(200).json(incidencias);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/incidencias/:id
 */
async function getById(req, res, next) {
  try {
    const incidencia = await incidenciasService.getById(req.params.id);
    res.status(200).json(incidencia);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/incidencias
 */
async function create(req, res, next) {
  try {
    const incidencia = await incidenciasService.create(req.body);
    res.status(201).json(incidencia);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/v1/incidencias/:id
 */
async function update(req, res, next) {
  try {
    const incidencia = await incidenciasService.update(req.params.id, req.body);
    res.status(200).json(incidencia);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/v1/incidencias/:id
 */
async function remove(req, res, next) {
  try {
    await incidenciasService.remove(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove
};
