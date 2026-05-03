"""Smart schedule service — merges prayers and tasks into a timeline."""
from datetime import datetime, date
from services.prayer_service import get_prayer_times
from services.task_service import get_today_tasks, get_prayer_log


def get_today_schedule(city: str = None, country: str = None) -> list:
    """
    Build a unified timeline of today's prayers and tasks.
    
    Returns:
        Sorted list of schedule items.
    """
    schedule = []

    # Add prayer times
    prayer_data = get_prayer_times(city, country)
    prayer_log = {p["prayer_name"]: p["completed"] for p in get_prayer_log()}

    for name, time_str in prayer_data.get("prayers", {}).items():
        if time_str == "N/A":
            continue
        clean_time = time_str.split(" ")[0].strip()
        schedule.append({
            "time": clean_time,
            "title": f"{name} Prayer",
            "type": "prayer",
            "status": "completed" if prayer_log.get(name) else "pending",
            "sortable": clean_time
        })

    # Add today's tasks
    tasks = get_today_tasks()
    for task in tasks:
        t = task.get("due_time", "")
        schedule.append({
            "time": t if t else "All Day",
            "title": task["title"],
            "type": task.get("category", "other"),
            "status": task.get("status", "pending"),
            "task_id": task["id"],
            "priority": task.get("priority", "medium"),
            "subject": task.get("subject", ""),
            "sortable": t if t else "99:99"
        })

    # Sort by time
    schedule.sort(key=lambda x: x["sortable"])

    # Suggest study blocks (gaps > 45 min between timed events)
    timed = [s for s in schedule if s["sortable"] != "99:99"]
    study_blocks = []
    for i in range(len(timed) - 1):
        try:
            t1 = datetime.strptime(timed[i]["sortable"], "%H:%M")
            t2 = datetime.strptime(timed[i + 1]["sortable"], "%H:%M")
            gap_min = (t2 - t1).total_seconds() / 60
            if gap_min >= 60:
                mid = t1.replace(minute=t1.minute + 15)
                study_blocks.append({
                    "time": mid.strftime("%H:%M"),
                    "title": f"📚 Study Block ({int(gap_min - 30)} min)",
                    "type": "suggestion",
                    "status": "suggested",
                    "sortable": mid.strftime("%H:%M")
                })
        except (ValueError, OverflowError):
            continue

    schedule.extend(study_blocks)
    schedule.sort(key=lambda x: x["sortable"])

    # Remove sortable key from output
    for item in schedule:
        item.pop("sortable", None)

    return schedule
