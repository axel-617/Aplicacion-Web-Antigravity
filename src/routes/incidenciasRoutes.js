const express = require('express');
const { validateIdParam } = require('../middlewares/validateId');
const incidenciasController = require('../controllers/incidenciasController');

const router = express.Router();

router.get('/', incidenciasController.list);
router.get('/:id', validateIdParam(), incidenciasController.getById);
router.post('/', incidenciasController.create);
router.put('/:id', validateIdParam(), incidenciasController.update);
router.delete('/:id', validateIdParam(), incidenciasController.remove);

module.exports = router;
