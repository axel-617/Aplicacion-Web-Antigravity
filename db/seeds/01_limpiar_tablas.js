/**
 * Seed 01: vacía primero la tabla hija (incidencias) y después las tablas padre
 * para respetar las restricciones ON DELETE RESTRICT.
 * @param {import('knex').Knex} knex
 */
exports.seed = async function seed(knex) {
  await knex('incidencias').del();
  await knex('categorias').del();
  await knex('tecnicos').del();
  await knex('usuarios').del();

  const hasSequence = await knex('sqlite_master')
    .where({ type: 'table', name: 'sqlite_sequence' })
    .first();

  if (hasSequence) {
    await knex('sqlite_sequence')
      .whereIn('name', ['usuarios', 'tecnicos', 'categorias', 'incidencias'])
      .del();
  }
};
