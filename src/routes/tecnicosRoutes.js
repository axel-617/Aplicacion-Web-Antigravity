const express = require('express');
const { validateIdParam } = require('../middlewares/validateId');
const tecnicosController = require('../controllers/tecnicosController');

const router = express.Router();

router.get('/', tecnicosController.list);
router.get('/:id', validateIdParam(), tecnicosController.getById);
router.post('/', tecnicosController.create);
router.put('/:id', validateIdParam(), tecnicosController.update);
router.delete('/:id', validateIdParam(), tecnicosController.remove);

module.exports = router;
