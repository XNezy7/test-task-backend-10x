/**
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  await knex.schema.createTable('box_tariffs', (table) => {
    table.increments('id').primary();
    table.date('tariff_date').notNullable();
    table.date('dt_next_box').nullable();
    table.date('dt_till_max').nullable();

    table.string('geo_name').notNullable();
    table.string('warehouse_name').notNullable();

    table.decimal('box_delivery_base', 14, 4).notNullable();
    table.decimal('box_delivery_coef_expr', 14, 4).notNullable();
    table.decimal('box_delivery_liter', 14, 4).notNullable();

    table.decimal('box_delivery_marketplace_base', 14, 4).notNullable();
    table.decimal('box_delivery_marketplace_coef_expr', 14, 4).notNullable();
    table.decimal('box_delivery_marketplace_liter', 14, 4).notNullable();

    table.decimal('box_storage_base', 14, 4).notNullable();
    table.decimal('box_storage_coef_expr', 14, 4).notNullable();
    table.decimal('box_storage_liter', 14, 4).notNullable();

    table.timestamps(true, true);

    table.unique(['tariff_date', 'geo_name', 'warehouse_name'], {
      indexName: 'box_tariffs_unique_date_geo_warehouse'
    });
  });
};

/**
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('box_tariffs');
};

