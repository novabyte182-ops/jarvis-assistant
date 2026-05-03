"""JARVIS AI Study Assistant — Flask Server."""
import os
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from models.database import init_db
from services import ai_service, prayer_service, task_service, schedule_service
from config import PORT, FLASK_ENV

# Initialize Flask
app = Flask(__name__, static_folder="../frontend", static_url_path="")
CORS(app)

# Initialize database
init_db()


# ─── Serve Frontend ───────────────────────────────────────
@app.route("/")
def serve_index():
    return send_from_directory(app.static_folder, "index.html")


@app.route("/<path:path>")
def serve_static(path):
    file_path = os.path.join(app.static_folder, path)
    if os.path.isfile(file_path):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, "index.html")


# ─── AI Chat ──────────────────────────────────────────────
@app.route("/api/chat", methods=["POST"])
def api_chat():
    data = request.get_json()
    if not data or not data.get("message"):
        return jsonify({"error": "Message is required."}), 400

    message = data["message"]
    history = data.get("history", [])

    try:
        response_text = ai_service.chat(message, history)
        return jsonify({"response": response_text})
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# ─── Prayer Times ─────────────────────────────────────────
@app.route("/api/prayers", methods=["GET"])
def api_prayers():
    city = request.args.get("city")
    country = request.args.get("country")
    method = request.args.get("method", type=int)

    times = prayer_service.get_prayer_times(city, country, method)
    next_prayer = prayer_service.get_next_prayer(times)

    return jsonify({"prayer_times": times, "next_prayer": next_prayer})


@app.route("/api/prayers/log", methods=["GET"])
def api_prayer_log():
    date_str = request.args.get("date")
    log = task_service.get_prayer_log(date_str)
    return jsonify({"log": log})


@app.route("/api/prayers/toggle", methods=["POST"])
def api_prayer_toggle():
    data = request.get_json()
    if not data or not data.get("prayer_name"):
        return jsonify({"error": "prayer_name is required."}), 400

    result = task_service.toggle_prayer(data["prayer_name"], data.get("date"))
    return jsonify(result)


# ─── Tasks ─────────────────────────────────────────────────
@app.route("/api/tasks", methods=["GET"])
def api_get_tasks():
    filters = {
        "category": request.args.get("category"),
        "priority": request.args.get("priority"),
        "status": request.args.get("status"),
        "search": request.args.get("search"),
        "sort": request.args.get("sort", "created_at"),
        "sort_dir": request.args.get("sort_dir", "DESC"),
    }
    tasks = task_service.get_tasks(filters)
    return jsonify({"tasks": tasks})


@app.route("/api/tasks", methods=["POST"])
def api_create_task():
    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body is required."}), 400
    try:
        task = task_service.create_task(data)
        return jsonify({"task": task}), 201
    except ValueError as e:
        return jsonify({"error": str(e)}), 400


@app.route("/api/tasks/<task_id>", methods=["GET"])
def api_get_task(task_id):
    task = task_service.get_task(task_id)
    if task is None:
        return jsonify({"error": "Task not found."}), 404
    return jsonify({"task": task})


@app.route("/api/tasks/<task_id>", methods=["PUT"])
def api_update_task(task_id):
    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body is required."}), 400
    task = task_service.update_task(task_id, data)
    if task is None:
        return jsonify({"error": "Task not found."}), 404
    return jsonify({"task": task})


@app.route("/api/tasks/<task_id>", methods=["DELETE"])
def api_delete_task(task_id):
    deleted = task_service.delete_task(task_id)
    if not deleted:
        return jsonify({"error": "Task not found."}), 404
    return jsonify({"message": "Task deleted."})


@app.route("/api/tasks/today", methods=["GET"])
def api_today_tasks():
    tasks = task_service.get_today_tasks()
    return jsonify({"tasks": tasks})


@app.route("/api/tasks/stats", methods=["GET"])
def api_task_stats():
    stats = task_service.get_task_stats()
    return jsonify({"stats": stats})


# ─── Schedule ──────────────────────────────────────────────
@app.route("/api/schedule/today", methods=["GET"])
def api_today_schedule():
    city = request.args.get("city")
    country = request.args.get("country")
    schedule = schedule_service.get_today_schedule(city, country)
    return jsonify({"schedule": schedule})


# ─── Error Handlers ────────────────────────────────────────
@app.errorhandler(404)
def not_found(e):
    return jsonify({"error": "Not found"}), 404


@app.errorhandler(500)
def server_error(e):
    return jsonify({"error": "Internal server error"}), 500


# ─── Run ───────────────────────────────────────────────────
if __name__ == "__main__":
    debug = FLASK_ENV == "development"
    print(f"\n[JARVIS] AI Study Assistant starting on port {PORT}...")
    print(f"   Mode: {'Development' if debug else 'Production'}")
    print(f"   Open: http://localhost:{PORT}\n")
    app.run(host="0.0.0.0", port=PORT, debug=debug)
