import { Pool } from 'pg';
const pool = new Pool();
export async function findOrders(req, res) {
  const customer = req.query.customer;
  const rows = await pool.query("SELECT * FROM orders WHERE customer = '" + customer + "'");
  res.json(rows.rows);
}
