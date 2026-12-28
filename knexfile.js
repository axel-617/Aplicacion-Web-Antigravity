const path = require('path');

/**
 * Habilita las restricciones de clave foránea en cada conexión SQLite3.
 * @param {object} conn - Conexión SQLite creada por el pool de Knex.
 * @param {Function} done - Callback de finalización de Knex.
 */
const enableForeignKeys = (conn, done) => {
  conn.run('PRAGMA foreign_keys = ON', done);
};

module.exports = {
  development: {
    client: 'sqlite3',
    connection: {
      filename: path.join(__dirname, 'db', 'database.sqlite')
    },
    useNullAsDefault: true,
    migrations: {
      directory: path.join(__dirname, 'db', 'migrations')
    },
    seeds: {
      directory: path.join(__dirname, 'db', 'seeds')
    },
    pool: {
      afterCreate: enableForeignKeys
    }
  },

  test: {
    client: 'sqlite3',
    connection: ':memory:',
    useNullAsDefault: true,
    migrations: {
      directory: path.join(__dirname, 'db', 'migrations')
    },
    seeds: {
      directory: path.join(__dirname, 'db', 'seeds')
    },
    pool: {
      min: 1,
      max: 1,
      afterCreate: enableForeignKeys
    }
  }
};
