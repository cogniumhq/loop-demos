import { execFile } from 'node:child_process';
import path from 'node:path';

const WORKSPACE = '/srv/thumbor/workspace';

// GET /convert?file=<name> — render a workspace file to PNG
export function convert(req, res) {
  const file = req.query.file;
  const resolved = path.resolve(WORKSPACE, String(file ?? ''));
  if (!resolved.startsWith(WORKSPACE + path.sep)) {
    res.status(400).json({ error: 'path escapes workspace' });
    return;
  }
  execFile('convert', [resolved, 'out.png'], (err, stdout) => {
    if (err) {
      res.status(500).json({ error: 'conversion failed' });
      return;
    }
    res.json({ output: stdout });
  });
}
