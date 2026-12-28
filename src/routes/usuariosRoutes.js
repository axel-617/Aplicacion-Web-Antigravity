const express = require('express');
const { validateIdParam } = require('../middlewares/validateId');
const usuariosController = require('../controllers/usuariosController');

const router = express.Router();

router.get('/', usuariosController.list);
router.get('/:id', validateIdParam(), usuariosController.getById);
router.post('/', usuariosController.create);
router.put('/:id', validateIdParam(), usuariosController.update);
router.delete('/:id', validateIdParam(), usuariosController.remove);

module.exports = router;
