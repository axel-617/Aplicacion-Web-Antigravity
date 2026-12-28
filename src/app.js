const path = require('path');
const express = require('express');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const usuariosRoutes = require('./routes/usuariosRoutes');
const tecnicosRoutes = require('./routes/tecnicosRoutes');
const categoriasRoutes = require('./routes/categoriasRoutes');
const incidenciasRoutes = require('./routes/incidenciasRoutes');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'API Gestión de Incidencias Informáticas operativa'
  });
});

app.use('/api/v1/usuarios', usuariosRoutes);
app.use('/api/v1/tecnicos', tecnicosRoutes);
app.use('/api/v1/categorias', categoriasRoutes);
app.use('/api/v1/incidencias', incidenciasRoutes);

app.use('/api/v1', notFoundHandler);
app.use(errorHandler);

module.exports = app;
