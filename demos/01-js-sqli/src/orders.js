import { Pool } from 'pg';

const pool = new Pool();

// GET /orders?customer=<name>
export async function findOrders(req, res) {
  const customer = req.query.customer;
  if (typeof customer !== 'string' || customer.length === 0) {
    res.status(400).json({ error: 'missing customer' });
    return;
  }
  const rows = await pool.query('SELECT * FROM orders WHERE customer = $1', [customer]);
  res.json(rows.rows);
}
