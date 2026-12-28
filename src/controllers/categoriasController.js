const categoriasService = require('../services/categoriasService');

/**
 * GET /api/v1/categorias
 */
async function list(_req, res, next) {
  try {
    const categorias = await categoriasService.list();
    res.status(200).json(categorias);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/categorias/:id
 */
async function getById(req, res, next) {
  try {
    const categoria = await categoriasService.getById(req.params.id);
    res.status(200).json(categoria);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/categorias
 */
async function create(req, res, next) {
  try {
    const categoria = await categoriasService.create(req.body);
    res.status(201).json(categoria);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/v1/categorias/:id
 */
async function update(req, res, next) {
  try {
    const categoria = await categoriasService.update(req.params.id, req.body);
    res.status(200).json(categoria);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/v1/categorias/:id
 */
async function remove(req, res, next) {
  try {
    await categoriasService.remove(req.params.id);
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
