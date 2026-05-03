"""Prayer times service using Aladhan API."""
import time
import requests
from datetime import datetime
from config import DEFAULT_CITY, DEFAULT_COUNTRY, PRAYER_METHOD

# Simple in-memory cache: { "city_country_method": { "data": ..., "timestamp": ... } }
_cache = {}
CACHE_TTL = 6 * 3600  # 6 hours in seconds

PRAYER_NAMES = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"]


def get_prayer_times(city: str = None, country: str = None, method: int = None) -> dict:
    """
    Fetch today's prayer times from Aladhan API.
    
    Args:
        city: City name (default from config).
        country: Country code (default from config).
        method: Calculation method ID (default from config).
    
    Returns:
        Dictionary with prayer times and metadata.
    """
    city = city or DEFAULT_CITY
    country = country or DEFAULT_COUNTRY
    method = method or PRAYER_METHOD

    cache_key = f"{city}_{country}_{method}_{datetime.now().strftime('%Y-%m-%d')}"

    # Check cache
    if cache_key in _cache:
        cached = _cache[cache_key]
        if time.time() - cached["timestamp"] < CACHE_TTL:
            return cached["data"]

    try:
        url = "https://api.aladhan.com/v1/timingsByCity"
        params = {
            "city": city,
            "country": country,
            "method": method
        }
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()

        if data.get("code") != 200:
            raise ValueError(f"Aladhan API error: {data.get('status', 'Unknown error')}")

        timings = data["data"]["timings"]
        date_info = data["data"]["date"]

        result = {
            "prayers": {
                "Fajr": timings.get("Fajr", "N/A"),
                "Sunrise": timings.get("Sunrise", "N/A"),
                "Dhuhr": timings.get("Dhuhr", "N/A"),
                "Asr": timings.get("Asr", "N/A"),
                "Maghrib": timings.get("Maghrib", "N/A"),
                "Isha": timings.get("Isha", "N/A"),
            },
            "date": date_info["readable"],
            "hijri": date_info["hijri"]["date"],
            "hijri_month": date_info["hijri"]["month"]["en"],
            "city": city,
            "country": country,
            "method": method,
            "timestamp": datetime.now().isoformat()
        }

        # Cache the result
        _cache[cache_key] = {"data": result, "timestamp": time.time()}

        return result

    except requests.RequestException as e:
        print(f"[JARVIS Prayer] Network error: {e}")
        return {
            "prayers": {p: "N/A" for p in PRAYER_NAMES},
            "date": datetime.now().strftime("%d %b %Y"),
            "hijri": "",
            "hijri_month": "",
            "city": city,
            "country": country,
            "method": method,
            "error": "Could not fetch prayer times. Check your internet connection.",
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        print(f"[JARVIS Prayer] Error: {e}")
        return {
            "prayers": {p: "N/A" for p in PRAYER_NAMES},
            "date": datetime.now().strftime("%d %b %Y"),
            "hijri": "",
            "hijri_month": "",
            "city": city,
            "country": country,
            "method": method,
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        }


def get_next_prayer(prayer_times: dict = None, city: str = None, country: str = None) -> dict:
    """
    Determine the next upcoming prayer.
    
    Returns:
        Dict with name, time, and remaining_seconds.
    """
    if prayer_times is None:
        prayer_times = get_prayer_times(city, country)

    now = datetime.now()
    prayers = prayer_times.get("prayers", {})

    for name in PRAYER_NAMES:
        time_str = prayers.get(name, "N/A")
        if time_str == "N/A":
            continue
        # Clean the time string (remove timezone info like "(PKT)")
        time_str_clean = time_str.split(" ")[0].strip()
        try:
            prayer_time = datetime.strptime(time_str_clean, "%H:%M").replace(
                year=now.year, month=now.month, day=now.day
            )
            if prayer_time > now:
                diff = (prayer_time - now).total_seconds()
                return {
                    "name": name,
                    "time": time_str_clean,
                    "remaining_seconds": int(diff)
                }
        except ValueError:
            continue

    # All prayers passed for today; next is Fajr tomorrow
    fajr_str = prayers.get("Fajr", "05:00").split(" ")[0].strip()
    return {
        "name": "Fajr (Tomorrow)",
        "time": fajr_str,
        "remaining_seconds": 0
    }
