const usuariosService = require('../services/usuariosService');

/**
 * GET /api/v1/usuarios
 */
async function list(_req, res, next) {
  try {
    const usuarios = await usuariosService.list();
    res.status(200).json(usuarios);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/usuarios/:id
 */
async function getById(req, res, next) {
  try {
    const usuario = await usuariosService.getById(req.params.id);
    res.status(200).json(usuario);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/usuarios
 */
async function create(req, res, next) {
  try {
    const usuario = await usuariosService.create(req.body);
    res.status(201).json(usuario);
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/v1/usuarios/:id
 */
async function update(req, res, next) {
  try {
    const usuario = await usuariosService.update(req.params.id, req.body);
    res.status(200).json(usuario);
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/v1/usuarios/:id
 */
async function remove(req, res, next) {
  try {
    await usuariosService.remove(req.params.id);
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
