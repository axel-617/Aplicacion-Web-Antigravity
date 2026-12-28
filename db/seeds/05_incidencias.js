/**
 * Seed 05: inserta 11 incidencias con estados y prioridades variados.
 * - Incluye 3 incidencias con id_tecnico = null (pendientes de asignación).
 * - Deja sin incidencias a: Elena Navarro (usuario), Pablo Herrera (técnico) y Telefonía (categoría).
 * @param {import('knex').Knex} knex
 */
exports.seed = async function seed(knex) {
  const usuarios = await knex('usuarios').select('id', 'email');
  const tecnicos = await knex('tecnicos').select('id', 'email');
  const categorias = await knex('categorias').select('id', 'nombre');

  const usuarioByEmail = Object.fromEntries(usuarios.map((u) => [u.email, u.id]));
  const tecnicoByEmail = Object.fromEntries(tecnicos.map((t) => [t.email, t.id]));
  const categoriaByNombre = Object.fromEntries(categorias.map((c) => [c.nombre, c.id]));

  await knex('incidencias').insert([
    {
      titulo: 'Sin conexión a internet en Finanzas',
      descripcion: 'Desde las 7:30 se ha caído la conexión con el servidor central.',
      estado: 'Abierta',
      prioridad: 'Alta',
      id_usuario: usuarioByEmail['carlos@empresa.com'],
      id_tecnico: tecnicoByEmail['ana@empresa.com'],
      id_categoria: categoriaByNombre['Redes']
    },
    {
      titulo: 'Posible correo de phishing recibido',
      descripcion: 'Varios empleados de RRHH recibieron un adjunto sospechoso.',
      estado: 'En proceso',
      prioridad: 'Alta',
      id_usuario: usuarioByEmail['laura@empresa.com'],
      id_tecnico: tecnicoByEmail['sergio@empresa.com'],
      id_categoria: categoriaByNombre['Seguridad']
    },
    {
      titulo: 'Error al exportar facturas en ERP',
      descripcion: 'El módulo de facturación se cierra al generar el PDF mensual.',
      estado: 'En proceso',
      prioridad: 'Media',
      id_usuario: usuarioByEmail['carlos@empresa.com'],
      id_tecnico: tecnicoByEmail['sergio@empresa.com'],
      id_categoria: categoriaByNombre['Software']
    },
    {
      titulo: 'Impresora de Comercial atascada',
      descripcion: 'Muestra error de rodillo en la bandeja 2 y no imprime contratos.',
      estado: 'Cerrada',
      prioridad: 'Baja',
      id_usuario: usuarioByEmail['javier@empresa.com'],
      id_tecnico: tecnicoByEmail['ana@empresa.com'],
      id_categoria: categoriaByNombre['Hardware']
    },
    {
      titulo: 'VPN corporativa desconecta cada 5 minutos',
      descripcion: 'El equipo comercial pierde la sesión trabajando en remoto.',
      estado: 'Abierta',
      prioridad: 'Alta',
      id_usuario: usuarioByEmail['javier@empresa.com'],
      id_tecnico: null,
      id_categoria: categoriaByNombre['Redes']
    },
    {
      titulo: 'Solicitud de licencia para editor gráfico',
      descripcion: 'Se requiere activar la licencia anual en el puesto de diseño.',
      estado: 'Cerrada',
      prioridad: 'Baja',
      id_usuario: usuarioByEmail['marta@empresa.com'],
      id_tecnico: tecnicoByEmail['sergio@empresa.com'],
      id_categoria: categoriaByNombre['Software']
    },
    {
      titulo: 'Monitor principal parpadea continuamente',
      descripcion: 'La pantalla secundaria funciona bien, pero la principal pierde señal.',
      estado: 'Abierta',
      prioridad: 'Media',
      id_usuario: usuarioByEmail['marta@empresa.com'],
      id_tecnico: null,
      id_categoria: categoriaByNombre['Hardware']
    },
    {
      titulo: 'Bloqueo de cuenta tras cambio de contraseña',
      descripcion: 'No permite iniciar sesión en el portal interno de Operaciones.',
      estado: 'En proceso',
      prioridad: 'Media',
      id_usuario: usuarioByEmail['david@empresa.com'],
      id_tecnico: tecnicoByEmail['sergio@empresa.com'],
      id_categoria: categoriaByNombre['Seguridad']
    },
    {
      titulo: 'Lentitud extrema en carpeta compartida de red',
      descripcion: 'Tarda más de dos minutos en abrir hojas de cálculo pesadas.',
      estado: 'Cerrada',
      prioridad: 'Media',
      id_usuario: usuarioByEmail['david@empresa.com'],
      id_tecnico: tecnicoByEmail['ana@empresa.com'],
      id_categoria: categoriaByNombre['Redes']
    },
    {
      titulo: 'Actualización de antivirus pendiente en portátil',
      descripcion: 'El agente de seguridad muestra advertencia de base de firmas obsoleta.',
      estado: 'Abierta',
      prioridad: 'Baja',
      id_usuario: usuarioByEmail['laura@empresa.com'],
      id_tecnico: null,
      id_categoria: categoriaByNombre['Seguridad']
    },
    {
      titulo: 'Fallo en lector de tarjetas de acceso',
      descripcion: 'El equipo de almacén no reconoce la tarjeta identificativa al iniciar turno.',
      estado: 'En proceso',
      prioridad: 'Alta',
      id_usuario: usuarioByEmail['david@empresa.com'],
      id_tecnico: tecnicoByEmail['ana@empresa.com'],
      id_categoria: categoriaByNombre['Hardware']
    }
  ]);
};
