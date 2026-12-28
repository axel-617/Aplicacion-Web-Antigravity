# Gestión de Incidencias Informáticas

## Descripción
Esta es una aplicación web para gestionar incidencias informáticas. Permite registrar, consultar, editar y eliminar incidencias, y también administrar los usuarios que las crean, los técnicos que las atienden y las categorías en las que se clasifican. La he desarrollado como actividad de aprendizaje de la primera evaluación de la asignatura de Sostenibilidad, utilizando Google Antigravity como asistente de desarrollo con IA. La planificación completa está en el archivo `PLAN.md`.

## Tecnologías utilizadas
- **Node.js** y **Express** para el backend y la API REST.
- **SQLite** como base de datos relacional, con **Knex** para las migraciones, los datos de prueba y las consultas.
- **HTML**, **CSS** y **JavaScript** sin frameworks para la interfaz web.
- **Jest** y **Supertest** para las pruebas automatizadas.

## Requisitos previos
- Node.js (`v26.14.0`) y `npm` instalados.
- Git para clonar el repositorio.

## Instalación y ejecución
1. Clonar el repositorio y entrar en la carpeta del proyecto.
2. Instalar las dependencias con:
   ```bash
   npm install
   ```
3. Crear las tablas de la base de datos con:
   ```bash
   npm run migrate
   ```
4. Cargar los datos de prueba con:
   ```bash
   npm run seed
   ```
5. Arrancar el servidor con:
   ```bash
   npm start
   ```
6. Abrir en el navegador: `http://localhost:3000`

Si hace falta deshacer la última migración se puede usar:
```bash
npm run migrate:rollback
```

## Pruebas automatizadas
Para ejecutar las pruebas hay que usar:
```bash
npm test
```

Las pruebas están en `tests/test.js` y usan una base de datos SQLite en memoria, por lo que no modifican los datos reales. Cubren las operaciones CRUD de los cuatro recursos (`incidencias`, `usuarios`, `tecnicos` y `categorias`), los errores `400`, `404` y `409`, los filtros de incidencias y la integridad de la base de datos. En mi última ejecución pasaron las 34 pruebas. Los resultados están guardados en `docs/evidencias/pruebas`.

## Modelo de datos
La base de datos tiene cuatro tablas relacionadas:
- `usuarios`: personas que registran incidencias.
- `tecnicos`: personas que atienden las incidencias.
- `categorias`: tipos de incidencia.
- `incidencias`: cada incidencia pertenece a un usuario y a una categoría, y puede tener un técnico asignado o ninguno.

Un usuario, un técnico o una categoría pueden tener varias incidencias (relación 1:N). Las claves foráneas están activadas, así que no se puede eliminar un usuario, técnico o categoría que tenga incidencias asociadas. El estado de la incidencia por defecto es `Abierta` y la prioridad por defecto es `Media`.

## API REST
La API está bajo `/api/v1` y tiene los recursos `usuarios`, `tecnicos`, `categorias` e `incidencias`. Cada uno tiene estos endpoints:
- `GET /api/v1/recurso`: lista todos los registros.
- `GET /api/v1/recurso/:id`: devuelve un registro.
- `POST /api/v1/recurso`: crea un registro.
- `PUT /api/v1/recurso/:id`: actualiza un registro.
- `DELETE /api/v1/recurso/:id`: elimina un registro.

La lista de incidencias incluye los nombres del usuario, el técnico y la categoría, y admite filtros por parámetros de la URL (`estado`, `prioridad`, `id_categoria`, `id_usuario` e `id_tecnico`, incluyendo `id_tecnico=sin_asignar` o `id_tecnico=null` en el supuesto de no haber ningún técnico asignado todavía a una incidencia).

También existe `GET /api/v1/health` para comprobar que el servidor funciona.

### Códigos de estado
- `200`: correcto.
- `201`: recurso creado.
- `204`: recurso eliminado.
- `400`: datos o identificador inválidos.
- `404`: recurso no encontrado.
- `409`: conflicto, por ejemplo un email o nombre duplicado, o intentar eliminar algo con incidencias asociadas (usuario, técnico, categoría).

Los errores siempre se devuelven con el formato `{"error": "mensaje"}`.

## Interfaz web
La interfaz está en `src/public` y se sirve desde el mismo servidor. Tiene una sección para cada recurso, con tabla de registros, formulario de creación y edición, filtros en las incidencias, confirmación antes de eliminar y mensajes de éxito y error.

## Estructura del proyecto

```text
gestion-de-incidencias-informaticas/
├── .agents/
│   └── skills/
│       ├── generacion-endpoints-rest/
│       │   └── SKILL.md
│       └── generacion-interfaces-crud/
│           └── SKILL.md
├── db/
│   ├── migrations/
│   │   └── 20261209000001_create_tables.js
│   ├── seeds/
│   │   ├── 01_limpiar_tablas.js
│   │   ├── 02_usuarios.js
│   │   ├── 03_tecnicos.js
│   │   ├── 04_categorias.js
│   │   └── 05_incidencias.js
│   └── database.sqlite
├── docs/
│   └── evidencias/
│       ├── pruebas/
│       │   ├── primera.txt
│       │   ├── segunda.txt
│       │   └── tercera.txt
│       └── screenshots/
├── src/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── categoriasController.js
│   │   ├── incidenciasController.js
│   │   ├── tecnicosController.js
│   │   └── usuariosController.js
│   ├── middlewares/
│   │   ├── errorHandler.js
│   │   └── validateId.js
│   ├── public/
│   │   ├── css/
│   │   │   └── styles.css
│   │   ├── js/
│   │   │   └── main.js
│   │   └── index.html
│   ├── routes/
│   │   ├── categoriasRoutes.js
│   │   ├── incidenciasRoutes.js
│   │   ├── tecnicosRoutes.js
│   │   └── usuariosRoutes.js
│   ├── services/
│   │   ├── categoriasService.js
│   │   ├── incidenciasService.js
│   │   ├── tecnicosService.js
│   │   ├── usuariosService.js
│   │   └── validation.js
│   ├── app.js
│   └── server.js
├── tests/
│   └── test.js
├── .gitignore
├── EVIDENCIAS.md
├── knexfile.js
├── package-lock.json
├── package.json
└── PLAN.md
```

## Skills personalizadas
En `.agents/skills/generacion-endpoints-rest/SKILL.md` está la Skill para que el agente genere los endpoints REST siguiendo siempre las mismas convenciones: estructura de rutas, métodos HTTP, validación, tratamiento de errores, formato de respuestas y códigos de estado.

En `.agents/skills/generacion-interfaces-crud/SKILL.md` está la Skill para los formularios de creación y edición, tablas de registros, confirmación antes de eliminar, mensajes de éxito y error, validación de formularios y reutilización de componentes.

## Uso de la IA
El desarrollo se hizo por fases siguiendo `PLAN.md`, revisando cada fase antes de pasar a la siguiente. Las evidencias de las interacciones con Google Antigravity están en `docs/evidencias/screenshots` y en `EVIDENCIAS.md`.
