const tecnicosService = require('../services/tecnicosService');

/**
 * GET /api/v1/tecnicos
 */
async function list(_req, res, next) {
  try {
    const tecnicos = await tecnicosService.list();
    res.status(200).json(tecnicos);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/tecnicos/:id
 */
async function getById(req, res, next) {
  try {
    const tecnico = await tecnicosService.getById(req.params.id);
    res.status(200).json(tecnico);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/tecnicos
 */
async function create(req, res, next) {
  try {
    const tecnico = await tecnicosService.create(req.body);
    res.status(201).json(tecnico);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/v1/tecnicos/:id
 */
async function update(req, res, next) {
  try {
    const tecnico = await tecnicosService.update(req.params.id, req.body);
    res.status(200).json(tecnico);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/v1/tecnicos/:id
 */
async function remove(req, res, next) {
  try {
    await tecnicosService.remove(req.params.id);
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
