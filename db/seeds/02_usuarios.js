/**
 * Seed 02: inserta 6 usuarios de distintos departamentos.
 * El último usuario (Elena Navarro) queda sin incidencias asociadas para pruebas de DELETE (204).
 * @param {import('knex').Knex} knex
 */
exports.seed = async function seed(knex) {
  await knex('usuarios').insert([
    {
      nombre: 'Carlos López',
      email: 'carlos@empresa.com',
      departamento: 'Finanzas'
    },
    {
      nombre: 'Laura Martínez',
      email: 'laura@empresa.com',
      departamento: 'Recursos Humanos'
    },
    {
      nombre: 'Javier Sánchez',
      email: 'javier@empresa.com',
      departamento: 'Comercial'
    },
    {
      nombre: 'Marta Ruiz',
      email: 'marta@empresa.com',
      departamento: 'Marketing'
    },
    {
      nombre: 'David Torres',
      email: 'david@empresa.com',
      departamento: 'Operaciones'
    },
    {
      nombre: 'Elena Navarro',
      email: 'elena@empresa.com',
      departamento: 'Dirección'
    }
  ]);
};
