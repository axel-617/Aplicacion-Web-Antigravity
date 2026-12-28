const express = require('express');
const { validateIdParam } = require('../middlewares/validateId');
const categoriasController = require('../controllers/categoriasController');

const router = express.Router();

router.get('/', categoriasController.list);
router.get('/:id', validateIdParam(), categoriasController.getById);
router.post('/', categoriasController.create);
router.put('/:id', validateIdParam(), categoriasController.update);
router.delete('/:id', validateIdParam(), categoriasController.remove);

module.exports = router;
