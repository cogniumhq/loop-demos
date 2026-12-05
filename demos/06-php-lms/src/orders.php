<?php
// Local plugin: order lookup for the shop front page (Moodle DML style).

function local_orders_find($customer) {
    global $DB;
    return $DB->get_records_sql("SELECT * FROM {local_orders} WHERE customer = '" . $customer . "'");
}
