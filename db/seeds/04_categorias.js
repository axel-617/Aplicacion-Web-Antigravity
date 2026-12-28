/**
 * Seed 04: inserta 5 categorías de incidencias.
 * La quinta categoría (Telefonía) queda sin incidencias asociadas para pruebas de DELETE (204).
 * @param {import('knex').Knex} knex
 */
exports.seed = async function seed(knex) {
  await knex('categorias').insert([
    {
      nombre: 'Seguridad',
      descripcion: 'Problemas de seguridad informática, accesos sospechosos o malware'
    },
    {
      nombre: 'Redes',
      descripcion: 'Fallos de conectividad Wi-Fi, VPN, cableado o acceso a servidores'
    },
    {
      nombre: 'Hardware',
      descripcion: 'Averías en equipos, monitores, impresoras o periféricos'
    },
    {
      nombre: 'Software',
      descripcion: 'Errores en aplicaciones corporativas, sistema operativo o licencias'
    },
    {
      nombre: 'Telefonía',
      descripcion: 'Incidencias con terminales VoIP y centralita'
    }
  ]);
};
