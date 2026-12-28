/**
 * Migración inicial: crea las tablas usuarios, tecnicos, categorias e incidencias.
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  await knex.schema.createTable('usuarios', (table) => {
    table.increments('id').primary();
    table.text('nombre').notNullable();
    table.text('email').notNullable().unique();
    table.text('departamento').notNullable();
  });

  await knex.schema.createTable('tecnicos', (table) => {
    table.increments('id').primary();
    table.text('nombre').notNullable();
    table.text('email').notNullable().unique();
    table.text('especialidad').notNullable();
  });

  await knex.schema.createTable('categorias', (table) => {
    table.increments('id').primary();
    table.text('nombre').notNullable().unique();
    table.text('descripcion').nullable();
  });

  await knex.schema.createTable('incidencias', (table) => {
    table.increments('id').primary();
    table.text('titulo').notNullable();
    table.text('descripcion').notNullable();
    table.text('fecha_creacion').notNullable().defaultTo(knex.raw('CURRENT_TIMESTAMP'));
    table.text('estado').notNullable().defaultTo('Abierta');
    table.text('prioridad').notNullable().defaultTo('Media');
    table
      .integer('id_usuario')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('usuarios')
      .onDelete('RESTRICT');
    table
      .integer('id_tecnico')
      .unsigned()
      .nullable()
      .references('id')
      .inTable('tecnicos')
      .onDelete('RESTRICT');
    table
      .integer('id_categoria')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('categorias')
      .onDelete('RESTRICT');

    table.check("estado IN ('Abierta', 'En proceso', 'Cerrada')", [], 'chk_incidencias_estado');
    table.check("prioridad IN ('Baja', 'Media', 'Alta')", [], 'chk_incidencias_prioridad');
  });
};

/**
 * Revierte la migración eliminando primero la tabla dependiente.
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('incidencias');
  await knex.schema.dropTableIfExists('categorias');
  await knex.schema.dropTableIfExists('tecnicos');
  await knex.schema.dropTableIfExists('usuarios');
};
