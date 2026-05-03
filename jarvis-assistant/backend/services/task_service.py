"""Task management service with SQLite storage."""
import uuid
from datetime import datetime, date
from models.database import get_db


def create_task(data: dict) -> dict:
    """Create a new task."""
    task_id = str(uuid.uuid4())
    now = datetime.now().isoformat()

    title = data.get("title", "").strip()
    if not title:
        raise ValueError("Task title is required.")

    conn = get_db()
    conn.execute(
        """INSERT INTO tasks (id, title, description, category, priority, due_date, due_time, subject, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            task_id,
            title,
            data.get("description", ""),
            data.get("category", "other"),
            data.get("priority", "medium"),
            data.get("due_date", None),
            data.get("due_time", None),
            data.get("subject", ""),
            "pending",
            now
        )
    )
    conn.commit()
    task = get_task(task_id, conn)
    conn.close()
    return task


def get_tasks(filters: dict = None) -> list:
    """Get tasks with optional filters."""
    conn = get_db()
    query = "SELECT * FROM tasks"
    conditions = []
    params = []

    if filters:
        if filters.get("category"):
            conditions.append("category = ?")
            params.append(filters["category"])
        if filters.get("priority"):
            conditions.append("priority = ?")
            params.append(filters["priority"])
        if filters.get("status"):
            conditions.append("status = ?")
            params.append(filters["status"])
        if filters.get("search"):
            conditions.append("(title LIKE ? OR description LIKE ?)")
            search_term = f"%{filters['search']}%"
            params.extend([search_term, search_term])

    if conditions:
        query += " WHERE " + " AND ".join(conditions)

    sort = filters.get("sort", "created_at") if filters else "created_at"
    sort_dir = filters.get("sort_dir", "DESC") if filters else "DESC"
    valid_sorts = {"created_at", "due_date", "priority", "title"}
    if sort not in valid_sorts:
        sort = "created_at"
    if sort_dir not in ("ASC", "DESC"):
        sort_dir = "DESC"

    if sort == "priority":
        query += f" ORDER BY CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END {sort_dir}"
    else:
        query += f" ORDER BY {sort} {sort_dir}"

    rows = conn.execute(query, params).fetchall()
    tasks = [dict(row) for row in rows]
    conn.close()
    return tasks


def get_task(task_id: str, conn=None) -> dict:
    """Get a single task by ID."""
    should_close = conn is None
    if conn is None:
        conn = get_db()
    row = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    if should_close:
        conn.close()
    if row is None:
        return None
    return dict(row)


def update_task(task_id: str, data: dict) -> dict:
    """Update an existing task."""
    conn = get_db()
    existing = get_task(task_id, conn)
    if existing is None:
        conn.close()
        return None

    # If marking as completed, set completed_at
    completed_at = existing.get("completed_at")
    new_status = data.get("status", existing["status"])
    if new_status == "completed" and existing["status"] != "completed":
        completed_at = datetime.now().isoformat()
    elif new_status != "completed":
        completed_at = None

    conn.execute(
        """UPDATE tasks SET title=?, description=?, category=?, priority=?, due_date=?, due_time=?, subject=?, status=?, completed_at=?
           WHERE id=?""",
        (
            data.get("title", existing["title"]),
            data.get("description", existing["description"]),
            data.get("category", existing["category"]),
            data.get("priority", existing["priority"]),
            data.get("due_date", existing["due_date"]),
            data.get("due_time", existing["due_time"]),
            data.get("subject", existing["subject"]),
            new_status,
            completed_at,
            task_id
        )
    )
    conn.commit()
    task = get_task(task_id, conn)
    conn.close()
    return task


def delete_task(task_id: str) -> bool:
    """Delete a task by ID."""
    conn = get_db()
    cursor = conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    conn.commit()
    deleted = cursor.rowcount > 0
    conn.close()
    return deleted


def get_today_tasks() -> list:
    """Get tasks due today."""
    today = date.today().isoformat()
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM tasks WHERE due_date = ? ORDER BY due_time ASC, priority ASC",
        (today,)
    ).fetchall()
    tasks = [dict(row) for row in rows]
    conn.close()
    return tasks


def get_task_stats() -> dict:
    """Get task completion statistics."""
    conn = get_db()
    total = conn.execute("SELECT COUNT(*) FROM tasks").fetchone()[0]
    completed = conn.execute("SELECT COUNT(*) FROM tasks WHERE status = 'completed'").fetchone()[0]
    pending = conn.execute("SELECT COUNT(*) FROM tasks WHERE status = 'pending'").fetchone()[0]
    in_progress = conn.execute("SELECT COUNT(*) FROM tasks WHERE status = 'in_progress'").fetchone()[0]

    today = date.today().isoformat()
    overdue = conn.execute(
        "SELECT COUNT(*) FROM tasks WHERE due_date < ? AND status != 'completed'",
        (today,)
    ).fetchone()[0]
    today_count = conn.execute(
        "SELECT COUNT(*) FROM tasks WHERE due_date = ?",
        (today,)
    ).fetchone()[0]

    conn.close()
    return {
        "total": total,
        "completed": completed,
        "pending": pending,
        "in_progress": in_progress,
        "overdue": overdue,
        "today": today_count
    }


# --- Prayer Log ---

def toggle_prayer(prayer_name: str, prayer_date: str = None) -> dict:
    """Toggle prayer completion status."""
    if prayer_date is None:
        prayer_date = date.today().isoformat()

    conn = get_db()
    row = conn.execute(
        "SELECT * FROM prayer_log WHERE prayer_name = ? AND date = ?",
        (prayer_name, prayer_date)
    ).fetchone()

    if row is None:
        pid = str(uuid.uuid4())
        conn.execute(
            "INSERT INTO prayer_log (id, prayer_name, date, completed, completed_at) VALUES (?, ?, ?, 1, ?)",
            (pid, prayer_name, prayer_date, datetime.now().isoformat())
        )
        completed = True
    else:
        new_status = 0 if row["completed"] else 1
        completed_at = datetime.now().isoformat() if new_status else None
        conn.execute(
            "UPDATE prayer_log SET completed = ?, completed_at = ? WHERE id = ?",
            (new_status, completed_at, row["id"])
        )
        completed = bool(new_status)

    conn.commit()
    conn.close()
    return {"prayer_name": prayer_name, "date": prayer_date, "completed": completed}


def get_prayer_log(prayer_date: str = None) -> list:
    """Get prayer completion log for a date."""
    if prayer_date is None:
        prayer_date = date.today().isoformat()

    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM prayer_log WHERE date = ?",
        (prayer_date,)
    ).fetchall()
    log = [dict(r) for r in rows]
    conn.close()
    return log
