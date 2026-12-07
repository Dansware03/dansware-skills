---
name: sqlite-ops
description: "Buenas prácticas, ajuste de rendimiento y diseño de esquemas para SQLite embebido (3.45–3.55+) en Python (sqlite3) y aplicaciones backend. Cubre modo WAL, busy_timeout, tablas STRICT, indexación, transacciones atómicas, aplicación de claves foráneas y optimización con EXPLAIN QUERY PLAN."
---

# SQLite Operations & Performance

Expert patterns for embedded SQLite in desktop and local backend applications using Python `sqlite3` (or any native SQLite driver).

## 1. Concurrency & Connection Calibration

SQLite is file-based. Multiple concurrent readers are supported, but only one writer at a time. To prevent `SQLITE_BUSY` or lock collisions, configure these PRAGMAs on connection initialization:

```sql
-- 1. Enable Write-Ahead Logging for concurrent reads + single writer
PRAGMA journal_mode = WAL;

-- 2. Balance durability and speed (safe and recommended in WAL mode)
PRAGMA synchronous = NORMAL;

-- 3. Enforce Foreign Keys (disabled by default in SQLite for legacy reasons)
PRAGMA foreign_keys = ON;

-- 4. Wait up to 5 seconds on lock contention before raising SQLITE_BUSY
PRAGMA busy_timeout = 5000;

-- 5. Keep temporary tables/indices in memory
PRAGMA temp_store = MEMORY;
```

### Python `sqlite3` Connection Setup

```python
import sqlite3
from pathlib import Path

def create_connection(db_path: Path) -> sqlite3.Connection:
    """Create a tuned SQLite connection with WAL mode and FK enforcement."""
    conn = sqlite3.connect(db_path, timeout=5.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    conn.execute("PRAGMA temp_store = MEMORY;")
    return conn
```

## 2. Transactions & Atomicity

- Wrap multi-statement mutations in explicit transactions (`with conn:` in Python `sqlite3`, or `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`).
- Keep write transactions as short as possible to release writer locks promptly.
- Use `executemany()` inside a single transaction for bulk inserts instead of committing per row.

```python
def save_batch(conn: sqlite3.Connection, rows: list[tuple[str, float]]) -> None:
    """Persist multiple rows atomically in one transaction."""
    with conn:
        conn.executemany(
            "INSERT INTO items (name, price) VALUES (?, ?)",
            rows,
        )
```

## 3. Query Optimization & Indexing

- Use `EXPLAIN QUERY PLAN` before suspect queries to verify index usage and avoid full table scans (`SCAN`).
- SQLite does **not** auto-index foreign key columns—always create indexes on FK columns and frequent filter columns (`WHERE user_id = ?`, `WHERE status = 'active'`).
- Select only needed columns instead of `SELECT *`.
- Use keyset pagination (`WHERE id > ? ORDER BY id LIMIT ?`) or `LIMIT/OFFSET` for large datasets.

## 4. SQLite Schema Integrity (`STRICT` Tables)

- Prefer **`STRICT` tables** (SQLite 3.37+) to enforce declared column types (`INT`, `INTEGER`, `REAL`, `TEXT`, `BLOB`) instead of permissive dynamic affinity:

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    age INT,
    balance REAL NOT NULL DEFAULT 0.0
) STRICT;
```

- Format dates/timestamps in ISO-8601 (`YYYY-MM-DD` or `YYYY-MM-DDTHH:MM:SSZ`) so lexicographical sorting and `strftime()` / `unixepoch()` work reliably.
