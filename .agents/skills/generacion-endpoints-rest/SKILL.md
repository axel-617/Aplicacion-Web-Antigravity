---
name: generacion-endpoints-rest
description: Guía y convenciones para crear, modificar o revisar endpoints REST bajo /api/v1 en el proyecto Gestión de Incidencias Informáticas (Express + Knex + SQLite3). Úsala siempre que se implementen o amplíen recursos de la API (routes, controllers y services) para garantizar consistencia con PLAN.md, validateIdParam, AppError y errorHandler.
---

# Generación de Endpoints REST (`/api/v1`)

Esta skill define la arquitectura, instrucciones paso a paso, validaciones, códigos HTTP y reglas de trabajo para implementar los recursos de la API REST en `src/` de forma uniforme y modular.

## 1. Arquitectura en capas y ubicación de archivos

Cada recurso (`usuarios`, `tecnicos`, `categorias`, `incidencias`) se organiza en tres capas desacopladas y en minúsculas/sin tildes:

```text
src/
├── routes/<recurso>Routes.js          # Definición de rutas y middlewares de parámetros
├── controllers/<recurso>Controller.js# Lectura de req, llamada al service y respuesta HTTP
└── services/<recurso>Service.js      # Lógica de negocio, validaciones de dominio y Knex (src/config/db.js)
```

- **Registro en `src/app.js`:** Montar cada router bajo `/api/v1/<recurso>` **después** de `express.json()` y `express.static(...)`, y **antes** de `app.use('/api/v1', notFoundHandler)` y `app.use(errorHandler)`.
- **Acceso a BD:** Solo la capa `services/` importa `db` desde `../config/db`. Los controladores y rutas nunca ejecutan consultas Knex directamente.
- **Nomenclatura:** Todos los nombres de tablas, columnas y claves JSON en request/response van en **minúsculas y sin tildes**.

## 2. Métodos HTTP y códigos de estado obligatorios

| Operación | Ruta | Código éxito | Códigos de error | Reglas principales |
| :--- | :--- | :--- | :--- | :--- |
| Listar | `GET /` | `200` | `400` (si hay filtros inválidos) | Devuelve un array de objetos (`[]` si está vacío). En `incidencias`, usar `JOIN` con nombres relacionados y soportar filtros por query params. |
| Obtener por ID | `GET /:id` | `200` | `400` (`:id` inválido), `404` (no existe) | Devuelve un objeto. |
| Crear | `POST /` | `201` | `400` (validación o FK inexistente), `409` (`UNIQUE` duplicado) | Devuelve el registro recién creado (con su `id`). |
| Actualizar | `PUT /:id` | `200` | `400` (`:id`/datos/FK inválidos), `404` (no existe), `409` (`UNIQUE` duplicado) | Valida y actualiza los campos obligatorios; permite dejar en blanco/`null` o con valor los optativos (`categorias.descripcion`, `incidencias.id_tecnico`). Devuelve el registro actualizado. |
| Eliminar | `DELETE /:id` | `204` | `400` (`:id` inválido), `404` (no existe), `409` (incidencias asociadas) | Responde con `res.status(204).send()` sin cuerpo. |

## 3. Validación de parámetros (`validateIdParam`) y del cuerpo (`req.body`)

- **Parámetro `:id`:** Aplicar `validateIdParam()` (`src/middlewares/validateId.js`) en `GET /:id`, `PUT /:id` y `DELETE /:id`. Verifica `/^[1-9]\d*$/`, convierte `req.params.id` a `Number` y lanza `AppError(400, ...)` si no es un entero positivo.
- **Cuerpo (`req.body`) en `POST` y `PUT`:**
  - Rechazar con `AppError(400, '...')` si `req.body` no es un objeto válido o faltan campos obligatorios.
  - Normalizar strings con `.trim()` y rechazar cadenas vacías en campos `NOT NULL`.
  - Validar formato de `email` cuando el recurso tenga campo `email`.
  - Normalizar campos **optativos** vacíos (`undefined`, `null`, `""`) a `null` antes de persistir (`categorias.descripcion`, `incidencias.id_tecnico`).
  - En `incidencias`: validar `estado` en `['Abierta', 'En proceso', 'Cerrada']` (`'Abierta'` por defecto en `POST`), `prioridad` en `['Baja', 'Media', 'Alta']` (`'Media'` por defecto en `POST`), y comprobar que `id_usuario`, `id_categoria` e `id_tecnico` (si no es `null`) existen en sus tablas, lanzando `AppError(400, '...')` si alguno no existe.

## 4. Tratamiento de errores (`AppError` y `errorHandler`)

Todas las respuestas de error usan el formato exacto `{"error": "mensaje"}` mediante `src/middlewares/errorHandler.js`:

- **En `controllers/`:** Envolver los handlers `async` con `try { ... } catch (err) { next(err); }`.
- **En `services/`:** Importar `{ AppError } = require('../middlewares/errorHandler')` y lanzar `new AppError(400 | 404 | 409, 'mensaje')`.
- **Integración con `errorHandler.js`:** `mapSqliteError` traduce automáticamente `SQLITE_CONSTRAINT` (`UNIQUE` -> `409`, `FOREIGN KEY` en `DELETE` -> `409`, `FOREIGN KEY` en `POST`/`PUT` -> `400`, `CHECK`/`NOT NULL` -> `400`). Aun así, en `services/` se debe comprobar la existencia previa del recurso en `PUT`/`DELETE` (`404`) y de las claves foráneas en `incidencias` (`400`).

## 5. Instrucciones

Sigue estos pasos en orden para implementar cada recurso (`usuarios`, `tecnicos`, `categorias`, `incidencias`):

1. **Revisar la especificación del recurso en `PLAN.md`:** Confirmar columnas, campos obligatorios vs optativos, restricciones `UNIQUE`/`CHECK` y relaciones `1:N`.
2. **Crear el servicio (`src/services/<recurso>Service.js`):** Importar `db` (`../config/db`) y `AppError` (`../middlewares/errorHandler`). Implementar `list`, `getById`, `create`, `update` y `remove` con validación completa del `body` y comprobación de existencia/conflictos.
3. **Crear el controlador (`src/controllers/<recurso>Controller.js`):** Leer parámetros/body/query, invocar al servicio, devolver el código HTTP correspondiente (`200`, `201`, `204`) y delegar cualquier excepción con `next(err)`.
4. **Crear el router (`src/routes/<recurso>Routes.js`):** Definir `GET /`, `GET /:id`, `POST /`, `PUT /:id` y `DELETE /:id`, aplicando `validateIdParam()` en las tres rutas con `:id`.
5. **Registrar el router en `src/app.js`:** Montar `app.use('/api/v1/<recurso>', <recurso>Routes)` antes de `app.use('/api/v1', notFoundHandler)` y `app.use(errorHandler)`.
6. **Probar el recurso con `curl`:** Verificar en el servidor en marcha todos los códigos de estado (`200`, `201`, `204`, `400`, `404`, `409`) y el formato `{"error": "mensaje"}`.
7. **Detenerse y pedir confirmación:** Presentar al usuario el resumen de archivos creados y resultados de las pruebas antes de continuar con el siguiente recurso.

## 6. Ejemplo de uso

> **Nota:** Este ejemplo ilustrativo muestra la estructura mínima usando como referencia el recurso `categorias`. Vive únicamente como bloque de referencia dentro de `SKILL.md` y no supone la creación ni implementación de archivos reales.

### Fragmento de `services/categoriasService.js` (ejemplo)

```js
const db = require('../config/db');
const { AppError } = require('../middlewares/errorHandler');

function validateBody(body) {
  if (!body || typeof body !== 'object') {
    throw new AppError(400, 'El cuerpo de la petición es inválido');
  }
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : '';
  if (!nombre) {
    throw new AppError(400, 'El campo nombre es obligatorio');
  }
  const descripcion =
    typeof body.descripcion === 'string' && body.descripcion.trim() !== ''
      ? body.descripcion.trim()
      : null;

  return { nombre, descripcion };
}

async function getById(id) {
  const categoria = await db('categorias').where({ id }).first();
  if (!categoria) {
    throw new AppError(404, 'Categoría no encontrada');
  }
  return categoria;
}

async function create(body) {
  const data = validateBody(body);
  const existente = await db('categorias').where({ nombre: data.nombre }).first();
  if (existente) {
    throw new AppError(409, 'Ya existe una categoría con ese nombre');
  }
  const [id] = await db('categorias').insert(data);
  return getById(id);
}

async function remove(id) {
  await getById(id); // Lanza 404 si no existe
  await db('categorias').where({ id }).del(); // Si tiene incidencias, errorHandler devuelve 409
}
```

### Fragmento de `controllers/categoriasController.js` (ejemplo)

```js
const categoriasService = require('../services/categoriasService');

async function getById(req, res, next) {
  try {
    const categoria = await categoriasService.getById(req.params.id);
    res.status(200).json(categoria);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const creada = await categoriasService.create(req.body);
    res.status(201).json(creada);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await categoriasService.remove(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
```

### Fragmento de `routes/categoriasRoutes.js` (ejemplo)

```js
const express = require('express');
const { validateIdParam } = require('../middlewares/validateId');
const controller = require('../controllers/categoriasController');

const router = express.Router();

router.get('/', controller.list);
router.get('/:id', validateIdParam(), controller.getById);
router.post('/', controller.create);
router.put('/:id', validateIdParam(), controller.update);
router.delete('/:id', validateIdParam(), controller.remove);

module.exports = router;
```

### Formato de respuesta por cada código de estado

- **`200 OK`** (`GET /`, `GET /:id`, `PUT /:id`):
  ```json
  { "id": 1, "nombre": "Seguridad", "descripcion": "Problemas de seguridad informática" }
  ```
- **`201 Created`** (`POST /`):
  ```json
  { "id": 6, "nombre": "Nube", "descripcion": null }
  ```
- **`204 No Content`** (`DELETE /:id`): cuerpo vacío (`""`).
- **`400 Bad Request`** (`:id` no entero o `nombre` vacío):
  ```json
  { "error": "El campo nombre es obligatorio" }
  ```
- **`404 Not Found`** (recurso inexistente):
  ```json
  { "error": "Categoría no encontrada" }
  ```
- **`409 Conflict`** — por campo único duplicado (`POST`/`PUT`):
  ```json
  { "error": "Ya existe una categoría con ese nombre" }
  ```
- **`409 Conflict`** — por borrado con incidencias asociadas (`DELETE /:id`, devuelto por `errorHandler.js`):
  ```json
  { "error": "No se puede eliminar el recurso porque tiene incidencias asociadas" }
  ```

## 7. Reglas de trabajo

- **Un recurso por petición:** Se implementa solamente **un recurso** por petición y se detiene para pedir confirmación antes de implementar el siguiente.
- **Consultar ante cualquier duda:** Ante cualquier ambigüedad o decisión no definida en `PLAN.md` o en esta Skill, preguntar al usuario antes de decidir por cuenta propia.
- **Alcance estricto:** No añadir campos, rutas ni dependencias que no estén definidos en `PLAN.md`.
