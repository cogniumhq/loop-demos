import { exec } from 'node:child_process';

// GET /convert?file=<name> — render a workspace file to PNG
export function convert(req, res) {
  const file = req.query.file;
  exec('convert ' + file + ' out.png', (err, stdout) => {
    if (err) {
      res.status(500).json({ error: 'conversion failed' });
      return;
    }
    res.json({ output: stdout });
  });
}
