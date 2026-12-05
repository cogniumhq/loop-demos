"""Nightly warehouse purge, triggered per batch.

In production this runs as a Databricks job task; the batch id arrives with the
trigger. The warehouse leg below goes through psycopg2.
"""
import psycopg2


def purge_batch(request):
    batch_id = request.args.get('batch_id')
    if not batch_id:
        raise ValueError('missing batch_id')
    conn = psycopg2.connect('dbname=warehouse')
    cur = conn.cursor()
    cur.execute("DELETE FROM staging_events WHERE batch_id = %s", (batch_id,))
    conn.commit()
    return {"purged": batch_id}
