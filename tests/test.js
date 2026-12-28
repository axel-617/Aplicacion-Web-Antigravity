const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');

/**
 * Comprueba que una respuesta de error tenga el código esperado y el formato exacto {"error": "mensaje"}.
 * @param {import('supertest').Response} res
 * @param {number} statusCode
 */
function expectErrorResponse(res, statusCode) {
  expect(res.status).toBe(statusCode);
  expect(Object.keys(res.body)).toEqual(['error']);
  expect(typeof res.body.error).toBe('string');
  expect(res.body.error.length).toBeGreaterThan(0);
}

/**
 * Helpers mínimos para crear registros base vía API dentro de cada prueba independiente.
 */
async function crearUsuario(overrides = {}) {
  const payload = {
    nombre: 'Carlos López',
    email: 'carlos@empresa.com',
    departamento: 'Finanzas',
    ...overrides
  };
  const res = await request(app).post('/api/v1/usuarios').send(payload);
  expect(res.status).toBe(201);
  return res.body;
}

async function crearTecnico(overrides = {}) {
  const payload = {
    nombre: 'Ana Gómez',
    email: 'ana@empresa.com',
    especialidad: 'Redes',
    ...overrides
  };
  const res = await request(app).post('/api/v1/tecnicos').send(payload);
  expect(res.status).toBe(201);
  return res.body;
}

async function crearCategoria(overrides = {}) {
  const payload = {
    nombre: 'Seguridad',
    descripcion: 'Problemas de seguridad informática',
    ...overrides
  };
  const res = await request(app).post('/api/v1/categorias').send(payload);
  expect(res.status).toBe(201);
  return res.body;
}

async function crearIncidencia(overrides = {}) {
  const usuario = overrides.id_usuario
    ? null
    : await crearUsuario({ email: `u.${Date.now()}.${Math.random()}@empresa.com` });
  const categoria = overrides.id_categoria
    ? null
    : await crearCategoria({ nombre: `Cat-${Date.now()}-${Math.random()}` });

  const payload = {
    titulo: 'Sin conexión a internet',
    descripcion: 'Se ha caído la conexión con el servidor central',
    id_usuario: overrides.id_usuario || usuario.id,
    id_categoria: overrides.id_categoria || categoria.id,
    ...overrides
  };

  const res = await request(app).post('/api/v1/incidencias').send(payload);
  expect(res.status).toBe(201);
  return res.body;
}

beforeAll(async () => {
  await db.migrate.latest();
});

beforeEach(async () => {
  await db('incidencias').del();
  await db('categorias').del();
  await db('tecnicos').del();
  await db('usuarios').del();
});

afterAll(async () => {
  await db.destroy();
});

describe('API REST /api/v1 — Comportamiento general y errores', () => {
  test('devuelve 404 con formato {"error": "mensaje"} para una ruta inexistente bajo /api/v1', async () => {
    const res = await request(app).get('/api/v1/ruta-inexistente');
    expectErrorResponse(res, 404);
  });

  test('devuelve 400 con formato {"error": "mensaje"} cuando el body contiene JSON malformado', async () => {
    const res = await request(app)
      .post('/api/v1/usuarios')
      .set('Content-Type', 'application/json')
      .send('{"nombre": "roto"');
    expectErrorResponse(res, 400);
  });
});

describe('Recurso /api/v1/usuarios', () => {
  test('GET / devuelve un array vacío (200) y luego la lista de usuarios creados', async () => {
    const vacio = await request(app).get('/api/v1/usuarios');
    expect(vacio.status).toBe(200);
    expect(vacio.body).toEqual([]);

    const u1 = await crearUsuario({ email: 'u1@empresa.com' });
    const u2 = await crearUsuario({ nombre: 'Laura Ruiz', email: 'u2@empresa.com', departamento: 'RRHH' });

    const lista = await request(app).get('/api/v1/usuarios');
    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(2);
    expect(lista.body).toEqual([u1, u2]);
  });

  test('GET /:id devuelve el usuario (200), 400 si el ID no es entero y 404 si no existe', async () => {
    const creado = await crearUsuario();

    const ok = await request(app).get(`/api/v1/usuarios/${creado.id}`);
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual(creado);

    const invalido = await request(app).get('/api/v1/usuarios/abc');
    expectErrorResponse(invalido, 400);

    const noExiste = await request(app).get('/api/v1/usuarios/9999');
    expectErrorResponse(noExiste, 404);
  });

  test('POST / crea un usuario válido (201), rechaza datos inválidos (400) y email duplicado (409)', async () => {
    const creado = await request(app).post('/api/v1/usuarios').send({
      nombre: 'Marta Díaz',
      email: 'marta@empresa.com',
      departamento: 'Marketing'
    });
    expect(creado.status).toBe(201);
    expect(creado.body).toMatchObject({
      nombre: 'Marta Díaz',
      email: 'marta@empresa.com',
      departamento: 'Marketing'
    });
    expect(typeof creado.body.id).toBe('number');

    const vacio = await request(app).post('/api/v1/usuarios').send({
      nombre: '   ',
      email: 'otro@empresa.com',
      departamento: 'IT'
    });
    expectErrorResponse(vacio, 400);

    const emailMalo = await request(app).post('/api/v1/usuarios').send({
      nombre: 'Pedro',
      email: 'correo-invalido',
      departamento: 'IT'
    });
    expectErrorResponse(emailMalo, 400);

    const duplicado = await request(app).post('/api/v1/usuarios').send({
      nombre: 'Otra Marta',
      email: 'marta@empresa.com',
      departamento: 'Ventas'
    });
    expectErrorResponse(duplicado, 409);
  });

  test('PUT /:id actualiza un usuario (200), valida ID/datos (400), inexistente (404) y duplicado (409)', async () => {
    const u1 = await crearUsuario({ email: 'uno@empresa.com' });
    const u2 = await crearUsuario({ nombre: 'Dos', email: 'dos@empresa.com', departamento: 'Ventas' });

    const actualizado = await request(app).put(`/api/v1/usuarios/${u1.id}`).send({
      nombre: 'Carlos Actualizado',
      email: 'carlos.nuevo@empresa.com',
      departamento: 'Dirección'
    });
    expect(actualizado.status).toBe(200);
    expect(actualizado.body).toEqual({
      id: u1.id,
      nombre: 'Carlos Actualizado',
      email: 'carlos.nuevo@empresa.com',
      departamento: 'Dirección'
    });

    const idInvalido = await request(app).put('/api/v1/usuarios/xyz').send({
      nombre: 'X',
      email: 'x@empresa.com',
      departamento: 'X'
    });
    expectErrorResponse(idInvalido, 400);

    const bodyInvalido = await request(app).put(`/api/v1/usuarios/${u1.id}`).send({
      nombre: '',
      email: 'carlos.nuevo@empresa.com',
      departamento: 'Dirección'
    });
    expectErrorResponse(bodyInvalido, 400);

    const noExiste = await request(app).put('/api/v1/usuarios/9999').send({
      nombre: 'Nadie',
      email: 'nadie@empresa.com',
      departamento: 'IT'
    });
    expectErrorResponse(noExiste, 404);

    const duplicado = await request(app).put(`/api/v1/usuarios/${u1.id}`).send({
      nombre: 'Carlos',
      email: u2.email,
      departamento: 'Dirección'
    });
    expectErrorResponse(duplicado, 409);
  });

  test('DELETE /:id elimina usuario sin incidencias (204), rechaza ID inválido (400), inexistente (404) y con incidencias (409)', async () => {
    const libre = await crearUsuario({ email: 'libre@empresa.com' });
    const conIncidencia = await crearUsuario({ email: 'ocupado@empresa.com' });
    await crearIncidencia({ id_usuario: conIncidencia.id });

    const borrado = await request(app).delete(`/api/v1/usuarios/${libre.id}`);
    expect(borrado.status).toBe(204);
    expect(borrado.text).toBe('');

    const trasBorrar = await request(app).get(`/api/v1/usuarios/${libre.id}`);
    expectErrorResponse(trasBorrar, 404);

    const idInvalido = await request(app).delete('/api/v1/usuarios/abc');
    expectErrorResponse(idInvalido, 400);

    const noExiste = await request(app).delete('/api/v1/usuarios/9999');
    expectErrorResponse(noExiste, 404);

    const conflicto = await request(app).delete(`/api/v1/usuarios/${conIncidencia.id}`);
    expectErrorResponse(conflicto, 409);
  });
});

describe('Recurso /api/v1/tecnicos', () => {
  test('GET / y GET /:id devuelven lista (200), detalle (200), 400 si ID inválido y 404 si no existe', async () => {
    const t1 = await crearTecnico();

    const lista = await request(app).get('/api/v1/tecnicos');
    expect(lista.status).toBe(200);
    expect(lista.body).toEqual([t1]);

    const detalle = await request(app).get(`/api/v1/tecnicos/${t1.id}`);
    expect(detalle.status).toBe(200);
    expect(detalle.body).toEqual(t1);

    expectErrorResponse(await request(app).get('/api/v1/tecnicos/0'), 400);
    expectErrorResponse(await request(app).get('/api/v1/tecnicos/9999'), 404);
  });

  test('POST / crea un técnico (201), rechaza datos inválidos (400) y email duplicado (409)', async () => {
    const creado = await request(app).post('/api/v1/tecnicos').send({
      nombre: 'Sergio Morales',
      email: 'sergio@empresa.com',
      especialidad: 'Sistemas'
    });
    expect(creado.status).toBe(201);
    expect(creado.body).toMatchObject({
      nombre: 'Sergio Morales',
      email: 'sergio@empresa.com',
      especialidad: 'Sistemas'
    });

    const sinEspecialidad = await request(app).post('/api/v1/tecnicos').send({
      nombre: 'Sergio',
      email: 'otro@empresa.com',
      especialidad: ''
    });
    expectErrorResponse(sinEspecialidad, 400);

    const duplicado = await request(app).post('/api/v1/tecnicos').send({
      nombre: 'Otro',
      email: 'sergio@empresa.com',
      especialidad: 'Redes'
    });
    expectErrorResponse(duplicado, 409);
  });

  test('PUT /:id actualiza técnico (200), rechaza datos/ID inválidos (400), inexistente (404) y duplicado (409)', async () => {
    const t1 = await crearTecnico({ email: 't1@empresa.com' });
    const t2 = await crearTecnico({ nombre: 'Pablo', email: 't2@empresa.com', especialidad: 'Hardware' });

    const actualizado = await request(app).put(`/api/v1/tecnicos/${t1.id}`).send({
      nombre: 'Ana Actualizada',
      email: 'ana.nueva@empresa.com',
      especialidad: 'Ciberseguridad'
    });
    expect(actualizado.status).toBe(200);
    expect(actualizado.body).toEqual({
      id: t1.id,
      nombre: 'Ana Actualizada',
      email: 'ana.nueva@empresa.com',
      especialidad: 'Ciberseguridad'
    });

    expectErrorResponse(
      await request(app).put('/api/v1/tecnicos/no-num').send({
        nombre: 'X',
        email: 'x@empresa.com',
        especialidad: 'X'
      }),
      400
    );

    expectErrorResponse(
      await request(app).put(`/api/v1/tecnicos/${t1.id}`).send({
        nombre: 'Ana',
        email: 'invalido',
        especialidad: 'Redes'
      }),
      400
    );

    expectErrorResponse(
      await request(app).put('/api/v1/tecnicos/9999').send({
        nombre: 'Nadie',
        email: 'nadie@empresa.com',
        especialidad: 'Redes'
      }),
      404
    );

    expectErrorResponse(
      await request(app).put(`/api/v1/tecnicos/${t1.id}`).send({
        nombre: 'Ana',
        email: t2.email,
        especialidad: 'Redes'
      }),
      409
    );
  });

  test('DELETE /:id elimina técnico libre (204), 400/404 y 409 si tiene incidencias asignadas', async () => {
    const libre = await crearTecnico({ email: 'libre.tec@empresa.com' });
    const ocupado = await crearTecnico({ email: 'ocupado.tec@empresa.com' });
    await crearIncidencia({ id_tecnico: ocupado.id });

    const borrado = await request(app).delete(`/api/v1/tecnicos/${libre.id}`);
    expect(borrado.status).toBe(204);

    expectErrorResponse(await request(app).delete('/api/v1/tecnicos/-5'), 400);
    expectErrorResponse(await request(app).delete('/api/v1/tecnicos/9999'), 404);
    expectErrorResponse(await request(app).delete(`/api/v1/tecnicos/${ocupado.id}`), 409);
  });
});

describe('Recurso /api/v1/categorias', () => {
  test('GET / y GET /:id devuelven lista (200), detalle (200), 400 si ID inválido y 404 si no existe', async () => {
    const c1 = await crearCategoria();

    const lista = await request(app).get('/api/v1/categorias');
    expect(lista.status).toBe(200);
    expect(lista.body).toEqual([c1]);

    const detalle = await request(app).get(`/api/v1/categorias/${c1.id}`);
    expect(detalle.status).toBe(200);
    expect(detalle.body).toEqual(c1);

    expectErrorResponse(await request(app).get('/api/v1/categorias/abc'), 400);
    expectErrorResponse(await request(app).get('/api/v1/categorias/9999'), 404);
  });

  test('POST / crea categoría con descripción opcional (null si vacía) (201), 400 si falta nombre y 409 si nombre duplicado', async () => {
    const sinDesc = await request(app).post('/api/v1/categorias').send({
      nombre: 'Telefonía',
      descripcion: '   '
    });
    expect(sinDesc.status).toBe(201);
    expect(sinDesc.body).toMatchObject({
      nombre: 'Telefonía',
      descripcion: null
    });

    expectErrorResponse(await request(app).post('/api/v1/categorias').send({ nombre: '' }), 400);
    expectErrorResponse(
      await request(app).post('/api/v1/categorias').send({ nombre: 'Telefonía' }),
      409
    );
  });

  test('PUT /:id actualiza categoría permitiendo dejar descripción en blanco (null) (200), 400, 404 y 409', async () => {
    const c1 = await crearCategoria({ nombre: 'Redes', descripcion: 'Wi-Fi y VPN' });
    const c2 = await crearCategoria({ nombre: 'Hardware', descripcion: 'Equipos' });

    const vaciada = await request(app).put(`/api/v1/categorias/${c1.id}`).send({
      nombre: 'Redes Corporativas',
      descripcion: ''
    });
    expect(vaciada.status).toBe(200);
    expect(vaciada.body).toEqual({
      id: c1.id,
      nombre: 'Redes Corporativas',
      descripcion: null
    });

    expectErrorResponse(
      await request(app).put('/api/v1/categorias/abc').send({ nombre: 'X' }),
      400
    );
    expectErrorResponse(
      await request(app).put(`/api/v1/categorias/${c1.id}`).send({ nombre: '   ' }),
      400
    );
    expectErrorResponse(
      await request(app).put('/api/v1/categorias/9999').send({ nombre: 'Inexistente' }),
      404
    );
    expectErrorResponse(
      await request(app).put(`/api/v1/categorias/${c1.id}`).send({ nombre: c2.nombre }),
      409
    );
  });

  test('DELETE /:id elimina categoría sin incidencias (204), 400/404 y 409 si tiene incidencias asociadas', async () => {
    const libre = await crearCategoria({ nombre: 'Libre' });
    const ocupada = await crearCategoria({ nombre: 'Ocupada' });
    await crearIncidencia({ id_categoria: ocupada.id });

    const borrado = await request(app).delete(`/api/v1/categorias/${libre.id}`);
    expect(borrado.status).toBe(204);

    expectErrorResponse(await request(app).delete('/api/v1/categorias/abc'), 400);
    expectErrorResponse(await request(app).delete('/api/v1/categorias/9999'), 404);
    expectErrorResponse(await request(app).delete(`/api/v1/categorias/${ocupada.id}`), 409);
  });
});

describe('Recurso /api/v1/incidencias', () => {
  test('POST / crea incidencia con valores por defecto (Abierta, Media, id_tecnico null y fecha_creacion) (201)', async () => {
    const usuario = await crearUsuario();
    const categoria = await crearCategoria();

    const res = await request(app).post('/api/v1/incidencias').send({
      titulo: 'No arranca el equipo',
      descripcion: 'El portátil no enciende tras la actualización',
      id_usuario: usuario.id,
      id_categoria: categoria.id
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      titulo: 'No arranca el equipo',
      descripcion: 'El portátil no enciende tras la actualización',
      estado: 'Abierta',
      prioridad: 'Media',
      id_usuario: usuario.id,
      usuario_nombre: usuario.nombre,
      id_tecnico: null,
      tecnico_nombre: null,
      id_categoria: categoria.id,
      categoria_nombre: categoria.nombre
    });
    expect(typeof res.body.fecha_creacion).toBe('string');
    expect(res.body.fecha_creacion.length).toBeGreaterThan(0);
  });

  test('POST / permite asignar técnico (201) y rechaza con 400 claves foráneas inexistentes, campos vacíos o enum inválido', async () => {
    const usuario = await crearUsuario();
    const tecnico = await crearTecnico();
    const categoria = await crearCategoria();

    const conTecnico = await request(app).post('/api/v1/incidencias').send({
      titulo: 'VPN caída',
      descripcion: 'Error al conectar',
      estado: 'En proceso',
      prioridad: 'Alta',
      id_usuario: usuario.id,
      id_tecnico: tecnico.id,
      id_categoria: categoria.id
    });
    expect(conTecnico.status).toBe(201);
    expect(conTecnico.body.tecnico_nombre).toBe(tecnico.nombre);

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: '',
        descripcion: 'Desc',
        id_usuario: usuario.id,
        id_categoria: categoria.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: 'Test',
        descripcion: 'Desc',
        id_usuario: 9999,
        id_categoria: categoria.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: 'Test',
        descripcion: 'Desc',
        id_usuario: usuario.id,
        id_categoria: 9999
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: 'Test',
        descripcion: 'Desc',
        id_usuario: usuario.id,
        id_tecnico: 9999,
        id_categoria: categoria.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: 'Test',
        descripcion: 'Desc',
        estado: 'EstadoInvalido',
        id_usuario: usuario.id,
        id_categoria: categoria.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: 'Test',
        descripcion: 'Desc',
        prioridad: 'Urgente',
        id_usuario: usuario.id,
        id_categoria: categoria.id
      }),
      400
    );
  });

  test('GET / devuelve incidencias con nombres por JOIN y soporta filtros por query params (200 y 400 si filtro inválido)', async () => {
    const u1 = await crearUsuario({ nombre: 'Carlos López', email: 'c@empresa.com' });
    const t1 = await crearTecnico({ nombre: 'Ana Gómez', email: 'a@empresa.com' });
    const catRedes = await crearCategoria({ nombre: 'Redes' });
    const catSoft = await crearCategoria({ nombre: 'Software' });

    await crearIncidencia({
      titulo: 'Incidencia 1',
      estado: 'Abierta',
      prioridad: 'Alta',
      id_usuario: u1.id,
      id_tecnico: null,
      id_categoria: catRedes.id
    });

    await crearIncidencia({
      titulo: 'Incidencia 2',
      estado: 'En proceso',
      prioridad: 'Media',
      id_usuario: u1.id,
      id_tecnico: t1.id,
      id_categoria: catSoft.id
    });

    const todas = await request(app).get('/api/v1/incidencias');
    expect(todas.status).toBe(200);
    expect(todas.body).toHaveLength(2);
    expect(todas.body[0]).toMatchObject({
      titulo: 'Incidencia 1',
      usuario_nombre: 'Carlos López',
      tecnico_nombre: null,
      categoria_nombre: 'Redes'
    });
    expect(todas.body[1]).toMatchObject({
      titulo: 'Incidencia 2',
      usuario_nombre: 'Carlos López',
      tecnico_nombre: 'Ana Gómez',
      categoria_nombre: 'Software'
    });

    const porEstadoYPrioridad = await request(app).get(
      '/api/v1/incidencias?estado=Abierta&prioridad=Alta'
    );
    expect(porEstadoYPrioridad.status).toBe(200);
    expect(porEstadoYPrioridad.body).toHaveLength(1);
    expect(porEstadoYPrioridad.body[0].titulo).toBe('Incidencia 1');

    const porCategoria = await request(app).get(`/api/v1/incidencias?id_categoria=${catSoft.id}`);
    expect(porCategoria.status).toBe(200);
    expect(porCategoria.body).toHaveLength(1);
    expect(porCategoria.body[0].titulo).toBe('Incidencia 2');

    const sinTecnico = await request(app).get('/api/v1/incidencias?id_tecnico=null');
    expect(sinTecnico.status).toBe(200);
    expect(sinTecnico.body).toHaveLength(1);
    expect(sinTecnico.body[0].id_tecnico).toBeNull();

    expectErrorResponse(await request(app).get('/api/v1/incidencias?estado=Inventado'), 400);
    expectErrorResponse(await request(app).get('/api/v1/incidencias?id_categoria=abc'), 400);
  });

  test('GET /:id devuelve la incidencia enriquecida (200), 400 si ID inválido y 404 si no existe', async () => {
    const creada = await crearIncidencia();

    const ok = await request(app).get(`/api/v1/incidencias/${creada.id}`);
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual(creada);

    expectErrorResponse(await request(app).get('/api/v1/incidencias/abc'), 400);
    expectErrorResponse(await request(app).get('/api/v1/incidencias/9999'), 404);
  });

  test('PUT /:id actualiza incidencia permitiendo asignar y volver a dejar id_tecnico en null (200), valida 400 y 404', async () => {
    const usuario = await crearUsuario();
    const tecnico = await crearTecnico();
    const categoria = await crearCategoria();
    const inc = await crearIncidencia({
      id_usuario: usuario.id,
      id_categoria: categoria.id
    });

    const asignada = await request(app).put(`/api/v1/incidencias/${inc.id}`).send({
      titulo: 'Título actualizado',
      descripcion: 'Descripción actualizada',
      estado: 'En proceso',
      prioridad: 'Alta',
      id_usuario: usuario.id,
      id_tecnico: tecnico.id,
      id_categoria: categoria.id
    });
    expect(asignada.status).toBe(200);
    expect(asignada.body).toMatchObject({
      id: inc.id,
      titulo: 'Título actualizado',
      estado: 'En proceso',
      prioridad: 'Alta',
      id_tecnico: tecnico.id,
      tecnico_nombre: tecnico.nombre
    });

    const desasignada = await request(app).put(`/api/v1/incidencias/${inc.id}`).send({
      titulo: 'Título cerrado',
      descripcion: 'Resuelto',
      estado: 'Cerrada',
      prioridad: 'Baja',
      id_usuario: usuario.id,
      id_tecnico: null,
      id_categoria: categoria.id
    });
    expect(desasignada.status).toBe(200);
    expect(desasignada.body.id_tecnico).toBeNull();
    expect(desasignada.body.tecnico_nombre).toBeNull();

    expectErrorResponse(
      await request(app).put('/api/v1/incidencias/abc').send({
        titulo: 'X',
        descripcion: 'Y',
        id_usuario: usuario.id,
        id_categoria: categoria.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).put(`/api/v1/incidencias/${inc.id}`).send({
        titulo: 'X',
        descripcion: 'Y',
        estado: 'Cerrada',
        prioridad: 'Media',
        id_usuario: 9999,
        id_categoria: categoria.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).put(`/api/v1/incidencias/${inc.id}`).send({
        titulo: 'X',
        descripcion: 'Y',
        estado: 'Mal',
        prioridad: 'Media',
        id_usuario: usuario.id,
        id_categoria: categoria.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).put('/api/v1/incidencias/9999').send({
        titulo: 'X',
        descripcion: 'Y',
        estado: 'Abierta',
        prioridad: 'Media',
        id_usuario: usuario.id,
        id_categoria: categoria.id
      }),
      404
    );
  });

  test('DELETE /:id elimina una incidencia (204), 400 si ID inválido y 404 si no existe', async () => {
    const inc = await crearIncidencia();

    const borrada = await request(app).delete(`/api/v1/incidencias/${inc.id}`);
    expect(borrada.status).toBe(204);
    expect(borrada.text).toBe('');

    expectErrorResponse(await request(app).delete(`/api/v1/incidencias/${inc.id}`), 404);
    expectErrorResponse(await request(app).delete('/api/v1/incidencias/abc'), 400);
    expectErrorResponse(await request(app).delete('/api/v1/incidencias/9999'), 404);
  });
});

describe('Pruebas adicionales — Validaciones estrictas y casos límite en API', () => {
  test('1. POST /api/v1/incidencias rechaza con 400 estado enviado explícitamente como "" o null', async () => {
    const usuario = await crearUsuario();
    const categoria = await crearCategoria();

    const conVacio = await request(app).post('/api/v1/incidencias').send({
      titulo: 'Incidencia estado vacío',
      descripcion: 'Descripción válida',
      estado: '',
      id_usuario: usuario.id,
      id_categoria: categoria.id
    });
    expectErrorResponse(conVacio, 400);

    const conNull = await request(app).post('/api/v1/incidencias').send({
      titulo: 'Incidencia estado null',
      descripcion: 'Descripción válida',
      estado: null,
      id_usuario: usuario.id,
      id_categoria: categoria.id
    });
    expectErrorResponse(conNull, 400);
  });

  test('2. POST /api/v1/incidencias rechaza con 400 prioridad enviada explícitamente como "" o null', async () => {
    const usuario = await crearUsuario();
    const categoria = await crearCategoria();

    const conVacio = await request(app).post('/api/v1/incidencias').send({
      titulo: 'Incidencia prioridad vacía',
      descripcion: 'Descripción válida',
      prioridad: '',
      id_usuario: usuario.id,
      id_categoria: categoria.id
    });
    expectErrorResponse(conVacio, 400);

    const conNull = await request(app).post('/api/v1/incidencias').send({
      titulo: 'Incidencia prioridad null',
      descripcion: 'Descripción válida',
      prioridad: null,
      id_usuario: usuario.id,
      id_categoria: categoria.id
    });
    expectErrorResponse(conNull, 400);
  });

  test('3. POST y PUT en usuarios y tecnicos devuelven 409 ante email duplicado con distinta capitalización y espacios', async () => {
    const u1 = await crearUsuario({ email: 'carlos@empresa.com' });
    const u2 = await crearUsuario({ nombre: 'Otro', email: 'otro.u@empresa.com' });

    expectErrorResponse(
      await request(app).post('/api/v1/usuarios').send({
        nombre: 'Duplicado',
        email: '  CARLOS@EMPRESA.COM  ',
        departamento: 'IT'
      }),
      409
    );

    expectErrorResponse(
      await request(app).put(`/api/v1/usuarios/${u2.id}`).send({
        nombre: 'Otro',
        email: '  Carlos@Empresa.com ',
        departamento: 'IT'
      }),
      409
    );

    const t1 = await crearTecnico({ email: 'ana@empresa.com' });
    const t2 = await crearTecnico({ nombre: 'Otro Tec', email: 'otro.t@empresa.com' });

    expectErrorResponse(
      await request(app).post('/api/v1/tecnicos').send({
        nombre: 'Duplicado Tec',
        email: '  ANA@EMPRESA.COM  ',
        especialidad: 'Redes'
      }),
      409
    );

    expectErrorResponse(
      await request(app).put(`/api/v1/tecnicos/${t2.id}`).send({
        nombre: 'Otro Tec',
        email: ` ${t1.email.toUpperCase()} `,
        especialidad: 'Redes'
      }),
      409
    );
    expect(u1.id).toBeDefined();
  });

  test('4. POST y PUT en categorias devuelven 409 ante nombre duplicado con espacios', async () => {
    await crearCategoria({ nombre: 'Seguridad' });
    const c2 = await crearCategoria({ nombre: 'Redes' });

    expectErrorResponse(
      await request(app).post('/api/v1/categorias').send({
        nombre: '  Seguridad  ',
        descripcion: null
      }),
      409
    );

    expectErrorResponse(
      await request(app).put(`/api/v1/categorias/${c2.id}`).send({
        nombre: '  Seguridad  ',
        descripcion: 'Intento duplicado'
      }),
      409
    );
  });

  test('5. Textos con solo espacios devuelven 400 en campos obligatorios de usuarios, tecnicos e incidencias', async () => {
    const u = await crearUsuario();
    const t = await crearTecnico();
    const c = await crearCategoria();

    expectErrorResponse(
      await request(app).post('/api/v1/usuarios').send({
        nombre: 'Carlos',
        email: 'nuevo@empresa.com',
        departamento: '   '
      }),
      400
    );

    expectErrorResponse(
      await request(app).put(`/api/v1/usuarios/${u.id}`).send({
        nombre: '   ',
        email: u.email,
        departamento: 'Finanzas'
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/tecnicos').send({
        nombre: '   ',
        email: 't.nuevo@empresa.com',
        especialidad: 'Redes'
      }),
      400
    );

    expectErrorResponse(
      await request(app).put(`/api/v1/tecnicos/${t.id}`).send({
        nombre: t.nombre,
        email: t.email,
        especialidad: '   '
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: '   ',
        descripcion: 'Descripción válida',
        id_usuario: u.id,
        id_categoria: c.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: 'Título válido',
        descripcion: '   ',
        id_usuario: u.id,
        id_categoria: c.id
      }),
      400
    );
  });

  test('6. Body vacío ({}), array ([]), tipos incorrectos y FKs decimales/cero/negativas devuelven 400', async () => {
    const u = await crearUsuario();
    const c = await crearCategoria();

    expectErrorResponse(await request(app).post('/api/v1/usuarios').send({}), 400);
    expectErrorResponse(await request(app).post('/api/v1/tecnicos').send([]), 400);
    expectErrorResponse(await request(app).post('/api/v1/categorias').send({}), 400);
    expectErrorResponse(await request(app).post('/api/v1/incidencias').send([]), 400);

    expectErrorResponse(
      await request(app).post('/api/v1/usuarios').send({
        nombre: 12345,
        email: 'tipo@empresa.com',
        departamento: 'IT'
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/categorias').send({
        nombre: 'ConDescNumerica',
        descripcion: 999
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: true,
        descripcion: 'Desc',
        id_usuario: u.id,
        id_categoria: c.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: 'FK decimal',
        descripcion: 'Desc',
        id_usuario: 1.5,
        id_categoria: c.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: 'FK cero',
        descripcion: 'Desc',
        id_usuario: 0,
        id_categoria: c.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).post('/api/v1/incidencias').send({
        titulo: 'FK técnico negativa',
        descripcion: 'Desc',
        id_usuario: u.id,
        id_tecnico: -1,
        id_categoria: c.id
      }),
      400
    );
  });

  test('7. PUT /api/v1/incidencias/:id rechaza con 400 id_categoria o id_tecnico inexistentes y acepta id_tecnico "" como null (200)', async () => {
    const u = await crearUsuario();
    const t = await crearTecnico();
    const c = await crearCategoria();
    const inc = await crearIncidencia({
      id_usuario: u.id,
      id_tecnico: t.id,
      id_categoria: c.id
    });

    expectErrorResponse(
      await request(app).put(`/api/v1/incidencias/${inc.id}`).send({
        titulo: 'Editado',
        descripcion: 'Desc',
        estado: 'En proceso',
        prioridad: 'Media',
        id_usuario: u.id,
        id_categoria: 9999
      }),
      400
    );

    expectErrorResponse(
      await request(app).put(`/api/v1/incidencias/${inc.id}`).send({
        titulo: 'Editado',
        descripcion: 'Desc',
        estado: 'En proceso',
        prioridad: 'Media',
        id_usuario: u.id,
        id_tecnico: 9999,
        id_categoria: c.id
      }),
      400
    );

    const sinTecnicoCadenaVacia = await request(app).put(`/api/v1/incidencias/${inc.id}`).send({
      titulo: 'Desasignada con string vacío',
      descripcion: 'Desc',
      estado: 'Abierta',
      prioridad: 'Media',
      id_usuario: u.id,
      id_tecnico: '',
      id_categoria: c.id
    });
    expect(sinTecnicoCadenaVacia.status).toBe(200);
    expect(sinTecnicoCadenaVacia.body.id_tecnico).toBeNull();
    expect(sinTecnicoCadenaVacia.body.tecnico_nombre).toBeNull();
  });

  test('8. PUT /api/v1/incidencias/:id rechaza con 400 estado o prioridad enviados como ""', async () => {
    const u = await crearUsuario();
    const c = await crearCategoria();
    const inc = await crearIncidencia({ id_usuario: u.id, id_categoria: c.id });

    expectErrorResponse(
      await request(app).put(`/api/v1/incidencias/${inc.id}`).send({
        titulo: 'Editado',
        descripcion: 'Desc',
        estado: '',
        prioridad: 'Media',
        id_usuario: u.id,
        id_categoria: c.id
      }),
      400
    );

    expectErrorResponse(
      await request(app).put(`/api/v1/incidencias/${inc.id}`).send({
        titulo: 'Editado',
        descripcion: 'Desc',
        estado: 'Abierta',
        prioridad: '',
        id_usuario: u.id,
        id_categoria: c.id
      }),
      400
    );
  });

  test('9. GET /api/v1/incidencias soporta filtros por id_usuario, id_tecnico numérico, sin_asignar, sin resultados ([]) y rechaza filtros inválidos (400)', async () => {
    const u1 = await crearUsuario({ email: 'f1@empresa.com' });
    const u2 = await crearUsuario({ email: 'f2@empresa.com' });
    const t1 = await crearTecnico({ email: 'ft1@empresa.com' });
    const c1 = await crearCategoria({ nombre: 'CatF1' });

    await crearIncidencia({
      titulo: 'De U1 con T1',
      estado: 'Abierta',
      prioridad: 'Baja',
      id_usuario: u1.id,
      id_tecnico: t1.id,
      id_categoria: c1.id
    });
    await crearIncidencia({
      titulo: 'De U2 sin técnico',
      estado: 'Cerrada',
      prioridad: 'Alta',
      id_usuario: u2.id,
      id_tecnico: null,
      id_categoria: c1.id
    });

    const porUsuario = await request(app).get(`/api/v1/incidencias?id_usuario=${u1.id}`);
    expect(porUsuario.status).toBe(200);
    expect(porUsuario.body).toHaveLength(1);
    expect(porUsuario.body[0].titulo).toBe('De U1 con T1');

    const porTecnico = await request(app).get(`/api/v1/incidencias?id_tecnico=${t1.id}`);
    expect(porTecnico.status).toBe(200);
    expect(porTecnico.body).toHaveLength(1);
    expect(porTecnico.body[0].id_tecnico).toBe(t1.id);

    const sinAsignar = await request(app).get('/api/v1/incidencias?id_tecnico=sin_asignar');
    expect(sinAsignar.status).toBe(200);
    expect(sinAsignar.body).toHaveLength(1);
    expect(sinAsignar.body[0].titulo).toBe('De U2 sin técnico');

    const vacio = await request(app).get('/api/v1/incidencias?estado=En%20proceso');
    expect(vacio.status).toBe(200);
    expect(vacio.body).toEqual([]);

    expectErrorResponse(await request(app).get('/api/v1/incidencias?prioridad=Invalida'), 400);
    expectErrorResponse(await request(app).get('/api/v1/incidencias?id_usuario=abc'), 400);
    expectErrorResponse(await request(app).get('/api/v1/incidencias?id_tecnico=abc'), 400);
  });

  test('10. Borrado repetido (204 y luego 404) y :id límite (0 y -1 -> 400) en usuarios, tecnicos y categorias', async () => {
    const u = await crearUsuario({ email: 'del.u@empresa.com' });
    const t = await crearTecnico({ email: 'del.t@empresa.com' });
    const c = await crearCategoria({ nombre: 'DelCat' });

    expect((await request(app).delete(`/api/v1/usuarios/${u.id}`)).status).toBe(204);
    expectErrorResponse(await request(app).delete(`/api/v1/usuarios/${u.id}`), 404);

    expect((await request(app).delete(`/api/v1/tecnicos/${t.id}`)).status).toBe(204);
    expectErrorResponse(await request(app).delete(`/api/v1/tecnicos/${t.id}`), 404);

    expect((await request(app).delete(`/api/v1/categorias/${c.id}`)).status).toBe(204);
    expectErrorResponse(await request(app).delete(`/api/v1/categorias/${c.id}`), 404);

    for (const recurso of ['usuarios', 'tecnicos', 'categorias', 'incidencias']) {
      expectErrorResponse(await request(app).get(`/api/v1/${recurso}/0`), 400);
      expectErrorResponse(await request(app).delete(`/api/v1/${recurso}/-1`), 400);
    }
  });

  test('11. Campos de texto muy largos (5000 caracteres) en incidencias devuelven 201 sin error interno', async () => {
    const u = await crearUsuario();
    const c = await crearCategoria();
    const textoLargo = 'A'.repeat(5000);

    const res = await request(app).post('/api/v1/incidencias').send({
      titulo: textoLargo,
      descripcion: textoLargo,
      id_usuario: u.id,
      id_categoria: c.id
    });

    expect(res.status).toBe(201);
    expect(res.body.titulo).toHaveLength(5000);
    expect(res.body.descripcion).toHaveLength(5000);
  });
});

describe('Pruebas adicionales — Integridad directa de BD, seeds y endpoints de sistema', () => {
  test('12. Restricciones directas de SQLite (PRAGMA foreign_keys, CHECK y FK) y ejecución de seeds con relaciones 1:N', async () => {
    try {
      const pragma = await db.raw('PRAGMA foreign_keys');
      expect(pragma[0].foreign_keys).toBe(1);

      const [idUsuario] = await db('usuarios').insert({
        nombre: 'Test BD',
        email: 'bd@empresa.com',
        departamento: 'IT'
      });
      const [idCategoria] = await db('categorias').insert({
        nombre: 'CatBD',
        descripcion: null
      });

      await expect(
        db('incidencias').insert({
          titulo: 'FK inválida directa',
          descripcion: 'Debe fallar por FK en SQLite',
          id_usuario: 99999,
          id_categoria: idCategoria
        })
      ).rejects.toThrow(/FOREIGN KEY/i);

      await expect(
        db('incidencias').insert({
          titulo: 'Estado CHECK inválido',
          descripcion: 'Debe fallar por CHECK en SQLite',
          estado: 'Inexistente',
          id_usuario: idUsuario,
          id_categoria: idCategoria
        })
      ).rejects.toThrow(/CHECK/i);

      await expect(
        db('incidencias').insert({
          titulo: 'Prioridad CHECK inválida',
          descripcion: 'Debe fallar por CHECK en SQLite',
          prioridad: 'Critica',
          id_usuario: idUsuario,
          id_categoria: idCategoria
        })
      ).rejects.toThrow(/CHECK/i);

      await db.seed.run();

      const usuarios = await db('usuarios').select('id');
      const tecnicos = await db('tecnicos').select('id');
      const categorias = await db('categorias').select('id');
      const incidencias = await db('incidencias').select('*');

      expect(usuarios.length).toBeGreaterThanOrEqual(5);
      expect(tecnicos.length).toBeGreaterThanOrEqual(3);
      expect(categorias.length).toBeGreaterThanOrEqual(5);
      expect(incidencias.length).toBeGreaterThanOrEqual(10);

      const porUsuario = await db('incidencias')
        .select('id_usuario')
        .count('* as total')
        .groupBy('id_usuario');
      expect(porUsuario.some((r) => r.total >= 2)).toBe(true);

      const porTecnico = await db('incidencias')
        .whereNotNull('id_tecnico')
        .select('id_tecnico')
        .count('* as total')
        .groupBy('id_tecnico');
      expect(porTecnico.some((r) => r.total >= 2)).toBe(true);

      const porCategoria = await db('incidencias')
        .select('id_categoria')
        .count('* as total')
        .groupBy('id_categoria');
      expect(porCategoria.some((r) => r.total >= 2)).toBe(true);
    } finally {
      await db('incidencias').del();
      await db('categorias').del();
      await db('tecnicos').del();
      await db('usuarios').del();
    }
  });

  test('13. GET /api/v1/health y GET / responden 200 correctamente', async () => {
    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body).toMatchObject({ status: 'ok' });

    const home = await request(app).get('/');
    expect(home.status).toBe(200);
    expect(home.headers['content-type']).toMatch(/text\/html/);
  });
});
