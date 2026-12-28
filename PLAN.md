# Gestión de Incidencias Informáticas

## 1. Descripción de la aplicación
Aplicación web completa (full-stack) para la gestión de incidencias informáticas en los diferentes departamentos de una empresa (recursos humanos, comercial, marketing...).

## 2. Funcionalidades que se implementarán
- La aplicación web debe tener una base de datos relacional (SQLite con cuatro tablas relacionadas en este caso).
- Una API REST que permita realizar operaciones CRUD completas (crear, leer, actualizar y borrar).
- Una interfaz web que consuma la API (usando únicamente Vanilla JavaScript) y para el backend se usará NodeJS.
- Validar los datos introducidos y gestionar adecuadamente los errores.

El objetivo es establecer un código limpio, modular, escalable, siguiendo estrictas y buenas prácticas de ingeniería de software.

## 3. Stack tecnológico
- **Backend:** Node.js con Express.js.
- **Frontend:** Vanilla JavaScript (ES6+), HTML5 semántico y CSS3 moderno. Estrictamente prohibido usar frameworks para el frontend (no React, no Vue, no Bootstrap, no Angular).
- **Base de datos:** SQLite3 (persistencia local en archivo).
- **Query Builder:** Knex.js (para migraciones y configuración).
- **Testing:** Jest y Supertest para pruebas funcionales automáticas de la API.

## 4. Arquitectura propuesta para el proyecto

```text
gestion-de-incidencias-informaticas/
├── .agents/
│   └── skills/
│       └── generacion-endpoints-rest/
│           └── SKILL.md     # skill reutilizable con convenciones para endpoints REST
├── src/
│   ├── config/
│   │   └── db.js            # instancia y conexión de Knex
│   ├── routes/              # definir endpoints de la API
│   ├── controllers/         # manejo de request/response y códigos HTTP
│   ├── services/            # lógica de negocio y llamadas a la BD con Knex
│   ├── middlewares/
│   │   ├── errorHandler.js  # manejo centralizado de errores y AppError
│   │   └── validateId.js    # validación de parámetro :id entero positivo
│   ├── public/
│   │   ├── index.html
│   │   ├── css/
│   │   │   └── styles.css
│   │   └── js/
│   │       └── main.js      # lógica Fetch API y manipulación del DOM
│   ├── app.js               # configuración de Express (exportable para tests)
│   └── server.js            # punto de entrada app.listen
├── db/
│   ├── migrations/          # archivos de migración de Knex
│   ├── seeds/               # archivos seed de Knex para poblar la BD
│   └── database.sqlite      # archivo de base de datos ignorado en producción/tests
├── PLAN.md
├── tests/
│   └── test.js              # pruebas funcionales automáticas de los endpoints
├── .gitignore               # ignora node_modules/ y db/database.sqlite
├── knexfile.js              # configuración de entornos de BD [dev, test (:memory:)]
└── package.json
```

## 5. Modelo de datos (Knex.js y SQLite3)

Todos los nombres de tablas y columnas en la base de datos y en los JSON de la API estarán en **minúsculas y sin tildes**.

### Tabla `usuarios`
Almacena las personas que comunican problemas informáticos:
- `id`: integer, primary key autoincrement
- `nombre`: text, not null
- `email`: text, not null unique
- `departamento`: text, not null

Ejemplo de registro:
- `id`: 1
- `nombre`: Carlos López
- `email`: carlos@empresa.com
- `departamento`: Finanzas

### Tabla `tecnicos`
Los responsables de solucionar las incidencias informáticas:
- `id`: integer, primary key autoincrement
- `nombre`: text, not null
- `email`: text, not null unique
- `especialidad`: text, not null

Ejemplo de registro:
- `id`: 2
- `nombre`: Ana Gómez
- `email`: ana@empresa.com
- `especialidad`: redes

### Tabla `categorias`
Permite clasificar las incidencias según el tipo de problema:
- `id`: integer, primary key autoincrement
- `nombre`: text, not null unique
- `descripcion`: text (optativo / nullable)

Ejemplo de registro:
- `id`: 1
- `nombre`: Seguridad
- `descripcion`: problemas de seguridad informática

### Tabla `incidencias`
Tabla principal de la aplicación web donde se almacenan todas las incidencias informáticas:
- `id`: integer, primary key autoincrement
- `titulo`: text, not null
- `descripcion`: text, not null
- `fecha_creacion`: text, default `current_timestamp`
- `estado`: text, not null default `'Abierta'` `CHECK (estado in ('Abierta', 'En proceso', 'Cerrada'))`
- `prioridad`: text, not null default `'Media'`, `CHECK (prioridad in ('Baja', 'Media', 'Alta'))`
- `id_usuario`: integer, not null, foreign key -> `usuarios(id)` `on delete restrict`
- `id_tecnico`: integer, nullable (por defecto `NULL`, pendiente de asignación), foreign key -> `tecnicos(id)` `on delete restrict`
- `id_categoria`: integer, not null, foreign key -> `categorias(id)` `on delete restrict`

Ejemplo de registro:
- `id`: 4
- `titulo`: Sin conexión a internet
- `descripcion`: desde las 7:30 se ha caído la conexión con el servidor
- `fecha_creacion`: (fecha y hora de cuando se registra la incidencia)
- `estado`: Abierta
- `prioridad`: Media

### Relaciones entre las tablas
- `usuarios` -> `incidencias` (1:N)
- `tecnicos` -> `incidencias` (1:N)
- `categorias` -> `incidencias` (1:N)

## 6. Criterios para comprobar que la aplicación funciona correctamente

### 1. Base de datos y entornos
- Las migraciones de Knex crean las 4 tablas sin errores en un entorno limpio, y los seeds en `db/seeds/` permiten poblar datos iniciales de prueba.
- La configuración de Knex (`src/config/db.js`) ejecutará `PRAGMA foreign_keys = ON` al crear cada conexión (`pool.afterCreate`) para activar y hacer cumplir las restricciones `FOREIGN KEY` y `ON DELETE RESTRICT`.
- Las claves foráneas están activas: insertar o actualizar una incidencia con `id_usuario`, `id_categoria` o `id_tecnico` (cuando se proporcione) inexistente es RECHAZADO.
- `id_usuario` e `id_categoria` son obligatorios (`NOT NULL`), mientras que `id_tecnico` permite `NULL` para incidencias pendientes de asignación.
- Los `CHECK` de `estado` y `prioridad` rechazan valores fuera de los permitidos.
- Los campos `email` (tablas `usuarios` y `tecnicos`) y `nombre` (tabla `categorias`) no admiten duplicados.
- En la tabla `incidencias` la `fecha_creacion` será por defecto un `current_timestamp` (fecha del momento en el que se registra la incidencia).
- En la tabla `incidencias` aparecerán por defecto en los apartados de `estado` `"Abierta"` y en `prioridad` `"Media"`.
- `knexfile.js` contará con un entorno `test` configurado con SQLite en memoria (`:memory:`), ejecutando las migraciones de forma aislada antes de los tests y cerrando la conexión al finalizar.

### 2. Reglas de las relaciones de la base de datos
- Un usuario puede registrar varias incidencias.
- Un técnico puede tener varias incidencias asignadas (y una incidencia puede estar sin técnico asignado inicialmente).
- Una categoría puede agrupar varias incidencias.

### 3. API REST (prefijo `/api/v1` y dependiendo del recurso usado: `usuarios`, `tecnicos`, `categorias`, `incidencias`)
- `GET /` - Obtener lista de `usuarios`, `tecnicos`, `categorias` o `incidencias` (en función de lo que se solicite) devolviendo un array de objetos con un código `200`.
  - En el caso de `GET /api/v1/incidencias`, la respuesta devolverá los nombres relacionados (usuario, técnico asignado si existe y categoría) mediante `JOIN`, y admitirá filtros por query params (por ejemplo `estado`, `prioridad`, `id_categoria`, `id_usuario`, `id_tecnico`).
- `GET /:id` - Obtener el recurso buscado por ID (código `200`, código `400` si `:id` no es un entero válido, y código `404` en el caso de no encontrarlo).
- `POST /` - Crear un nuevo recurso realizando las validaciones necesarias para cada una de las tablas en las que se desea insertar nueva información. Código `201` creado si todo está correctamente validado y en caso contrario código `400`.
- `PUT /:id` - Actualizar los datos del recurso que deseemos modificar: modifica y valida los campos obligatorios, y permite dejar en blanco/nulo o con datos los campos optativos (`categorias.descripcion`, `incidencias.id_tecnico`). Devuelve código `200` si se actualiza correctamente, `400` si los datos o el `:id` no son válidos, `404` si el recurso no existe (o `409` si viola una restricción `UNIQUE`).
- `DELETE /:id` - Eliminar un recurso que queramos (`usuarios`, `tecnicos`, `categorias`, `incidencias`) con código válido `204`, código `400` si `:id` no es un entero válido o código `404` en el caso de no encontrarlo.
- Un `id_usuario`, `id_tecnico` o `id_categoria` inexistente en el body (`POST` o `PUT` de incidencias) devolverá un código `400`.
- Eliminar un usuario, técnico o categoría con incidencias ASOCIADAS dará lugar a un código `409` (conflict).
- Insertar o actualizar (`POST` o `PUT`) un `email` duplicado en `usuarios` o `tecnicos`, o un `nombre` duplicado en `categorias`, devolverá un código `409`.
- Todas las respuestas de error tienen el formato `{"error": "mensaje"}`.

### 4. Interfaz web (Frontend Vanilla JS)
- **Listado:** Visualización clara de los recursos (`incidencias` mostrando los nombres relacionados mediante `JOIN`, además de filtros por estado/prioridad/categoría, y listados de `usuarios`, `tecnicos` y `categorias`).
- **Formularios:** Formularios accesibles en HTML5 + Vanilla JS para crear y editar registros, cargando dinámicamente los desplegables desde la API y permitiendo dejar en blanco los campos optativos (como `id_tecnico` sin asignar o `descripcion` de categoría).
- **Confirmación antes de borrar:** Solicitar confirmación explícita al usuario antes de ejecutar cualquier petición `DELETE`.
- **Mensajes de error y feedback:** Mostrar de forma clara en la interfaz los mensajes devueltos por la API (`{"error": "mensaje"}`), por ejemplo ante errores de validación (`400`) o conflictos al borrar/duplicar (`409`).

## 7. Checklist de implementación

### Fase 1: Inicialización y configuración del proyecto
- [x] **1.1** Crear `.gitignore` ignorando `node_modules/`, `db/database.sqlite` y archivos temporales/de cobertura.
- [x] **1.2** Crear `package.json` con dependencias (`express`, `knex`, `sqlite3`) y scripts (`start`, `migrate`, `migrate:rollback`, `seed`).
- [x] **1.3** Crear `knexfile.js` con los entornos `development` (`db/database.sqlite`) y `test` (`:memory:`), ambos con `pool.afterCreate` ejecutando `PRAGMA foreign_keys = ON`.
- [x] **1.4** Crear `src/config/db.js` exportando la instancia de Knex según `NODE_ENV`.

### Fase 2: Base de datos (Migraciones y Seeds)
- [x] **2.1** Crear la migración inicial en `db/migrations/` con las 4 tablas en minúsculas y sin tildes (`usuarios`, `tecnicos`, `categorias`, `incidencias`).
- [x] **2.2** Crear archivos numerados en `db/seeds/` para poblar datos iniciales de prueba.
- [x] **2.3** Ejecutar migraciones y seeds en entorno de desarrollo para verificar que la BD se crea sin errores.

### Fase 3: Núcleo de Express y manejo centralizado de errores
- [x] **3.1** Crear en `src/middlewares/` el manejo centralizado de errores (`{"error": "mensaje"}`) y traducción de restricciones SQLite (`400` / `409`).
- [x] **3.2** Crear middleware/helper de validación de parámetros (`:id` entero positivo -> `400`).
- [x] **3.3** Crear `src/app.js` configurando Express, estáticos de `src/public/`, `/api/v1`, 404 de API y middleware de errores (exportable).
- [x] **3.4** Crear `src/server.js` con `app.listen` (puerto `3000` por defecto o `process.env.PORT`).

### Fase 4: Creación de Skill personalizada
- [x] **4.1** Creación de la Skill de generación de endpoints REST (`.agents/skills/generacion-endpoints-rest/SKILL.md`).

### Fase 5: API REST (`/api/v1`) — Services, Controllers y Routes
- [x] **5.1** Implementar `usuarios` (`routes`, `controllers`, `services`) aplicando la Skill `generacion-endpoints-rest`.
- [x] **5.2** Implementar `tecnicos` (`routes`, `controllers`, `services`) aplicando la Skill `generacion-endpoints-rest`.
- [x] **5.3** Implementar `categorias` (`routes`, `controllers`, `services`) aplicando la Skill `generacion-endpoints-rest`.
- [x] **5.4** Implementar `incidencias` (`routes`, `controllers`, `services`) con `JOIN` y filtros por query params, aplicando la Skill `generacion-endpoints-rest`.

### Fase 6: Frontend Vanilla JS (`src/public/`)
- [x] **6.1** Crear `src/public/index.html` con HTML5 semántico (sin frameworks).
- [x] **6.2** Crear `src/public/css/styles.css` con CSS3 moderno y responsive.
- [x] **6.3** Crear `src/public/js/main.js` (ES6+ y Fetch API: listados, filtros, formularios, confirmación antes de borrar y mensajes de error).

### Fase 7: Verificación final
- [x] **7.1** Arrancar el servidor y comprobar el funcionamiento completo (API + interfaz web) frente a todos los criterios del punto 6 de `PLAN.md`.
- [x] **7.2** Pruebas automatizadas con Jest y Supertest (generar, ejecutar, analizar fallos, corregir).
