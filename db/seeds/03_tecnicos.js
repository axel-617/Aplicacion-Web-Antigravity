/**
 * Seed 03: inserta 3 técnicos con especialidades distintas.
 * El tercer técnico (Pablo Herrera) queda sin incidencias asociadas para pruebas de DELETE (204).
 * @param {import('knex').Knex} knex
 */
exports.seed = async function seed(knex) {
  await knex('tecnicos').insert([
    {
      nombre: 'Ana Gómez',
      email: 'ana@empresa.com',
      especialidad: 'Redes'
    },
    {
      nombre: 'Sergio Morales',
      email: 'sergio@empresa.com',
      especialidad: 'Sistemas'
    },
    {
      nombre: 'Pablo Herrera',
      email: 'pablo@empresa.com',
      especialidad: 'Hardware'
    }
  ]);
};
