const knexLib = require('knex');
const knexConfig = require('../../knexfile');

const env = process.env.NODE_ENV || 'development';

/** @type {import('knex').Knex} */
const knex = knexLib(knexConfig[env]);

module.exports = knex;

