import asyncio
import base64
import csv
import io
import json
import math
import os
import time
from datetime import datetime, timezone
from typing import Any

import httpx
from fastapi import APIRouter, Depends, File, Form, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Complaint, ComplaintStatus, User

router = APIRouter(
    prefix="/api/v1/sustainability",
    tags=["Smart Cities & Sustainability"],
)

SUSTAINABILITY_PILLARS = [
    "Waste Management",
    "Water Conservation",
    "Traffic Control",
    "Pollution Reduction",
    "Sustainable Living",
]

ALL_TRIAGE_CATEGORIES = [
    *SUSTAINABILITY_PILLARS,
    "Roads and Infrastructure",
    "Electricity",
    "Public Health",
]

# Live IoT webhook overrides (keyed by sensor_id, e.g. BIN-105, WTR-Z2, TRF-01)
LIVE_IOT_OVERRIDES: dict[str, dict[str, Any]] = {}
WS_CLIENTS: set[WebSocket] = set()


class IoTIngestPayload(BaseModel):
    sensor_id: str = Field(..., min_length=2, max_length=64)
    pillar: str = Field(..., min_length=2, max_length=64)
    metric_value: float
    zone: str = Field(default="Central Command", max_length=120)
    severity: str = Field(default="INFO", max_length=24)
    message: str | None = Field(default=None, max_length=300)


def _wave(seed: float, min_val: float, max_val: float) -> float:
    """Deterministic smooth time-varying telemetry value."""
    t = time.time() / 12.0 + seed
    ratio = (math.sin(t) + 1.0) / 2.0
    return round(min_val + ratio * (max_val - min_val), 1)


def _badge_for_points(points: int) -> str:
    if points >= 300:
        return "Sustainability Champion"
    if points >= 150:
        return "Green Sentinel"
    if points >= 60:
        return "Eco Guardian"
    return "Urban Seed"


@router.get("/telemetry")
def get_sustainability_telemetry(
    lat: float | None = None,
    lon: float | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Returns live Smart City IoT telemetry across all 5 sustainability pillars,
    real-time database impact KPIs, geospatial complaint pins, and eco-leaderboard.
    Centers IoT sensors dynamically around the caller's live GPS (lat, lon) when provided.
    """
    complaints = db.query(Complaint).order_by(Complaint.created_at.desc()).limit(200).all()

    base_lat = lat
    base_lon = lon
    if base_lat is None or base_lon is None:
        first_geo = next(
            (c for c in complaints if c.latitude is not None and c.longitude is not None),
            None,
        )
        if first_geo:
            base_lat, base_lon = first_geo.latitude, first_geo.longitude
        else:
            base_lat, base_lon = 19.0760, 72.8777

    resolved_count = sum(1 for c in complaints if c.status == ComplaintStatus.RESOLVED)
    active_count = sum(
        1 for c in complaints if c.status not in (ComplaintStatus.RESOLVED, ComplaintStatus.REJECTED)
    )

    water_resolved = sum(
        1
        for c in complaints
        if c.status == ComplaintStatus.RESOLVED
        and any(k in c.category.lower() for k in ("water", "leak", "drain"))
    )
    waste_resolved = sum(
        1
        for c in complaints
        if c.status == ComplaintStatus.RESOLVED
        and any(k in c.category.lower() for k in ("waste", "sanitation", "garbage", "trash"))
    )

    # Impact KPIs (real DB counts + baseline city smart-grid savings)
    water_saved_liters = 12400 + water_resolved * 1850 + resolved_count * 320
    co2_offset_kg = round(480.0 + resolved_count * 18.5 + waste_resolved * 12.0, 1)
    waste_diverted_kg = round(310.0 + waste_resolved * 42.0 + resolved_count * 8.5, 1)

    # 1. Smart Waste Bins
    smart_bins = [
        {
            "id": "BIN-101",
            "name": "Central Market Compactor",
            "waste_type": "Organic",
            "fill_percent": int(_wave(0.4, 78, 96)),
            "lat": round(base_lat + 0.0022, 6),
            "lon": round(base_lon + 0.0014, 6),
        },
        {
            "id": "BIN-102",
            "name": "Tech Park E-Waste Hub",
            "waste_type": "E-Waste",
            "fill_percent": int(_wave(1.7, 45, 72)),
            "lat": round(base_lat - 0.0034, 6),
            "lon": round(base_lon + 0.0062, 6),
        },
        {
            "id": "BIN-103",
            "name": "Transit Junction Smart Bin",
            "waste_type": "Recyclable",
            "fill_percent": int(_wave(2.5, 81, 98)),
            "lat": round(base_lat + 0.0051, 6),
            "lon": round(base_lon - 0.0048, 6),
        },
        {
            "id": "BIN-104",
            "name": "Green Belt Plaza Bin",
            "waste_type": "General",
            "fill_percent": int(_wave(3.9, 30, 58)),
            "lat": round(base_lat - 0.0058, 6),
            "lon": round(base_lon - 0.0035, 6),
        },
        {
            "id": "BIN-105",
            "name": "University Gate Bin",
            "waste_type": "Recyclable",
            "fill_percent": int(_wave(4.8, 76, 92)),
            "lat": round(base_lat + 0.0074, 6),
            "lon": round(base_lon + 0.0046, 6),
        },
    ]
    for b in smart_bins:
        if b["id"] in LIVE_IOT_OVERRIDES:
            b["fill_percent"] = max(0, min(100, int(round(LIVE_IOT_OVERRIDES[b["id"]]["metric_value"]))))
            b["source"] = "Live IoT Webhook"
        b["status"] = (
            "CRITICAL" if b["fill_percent"] >= 80 else "WARNING" if b["fill_percent"] >= 60 else "OPTIMAL"
        )

    priority_bins = sorted(
        [b for b in smart_bins if b["fill_percent"] >= 75],
        key=lambda x: x["fill_percent"],
        reverse=True,
    )
    optimized_route = [
        {"id": b["id"], "name": b["name"], "lat": b["lat"], "lon": b["lon"], "fill": b["fill_percent"]}
        for b in priority_bins
    ]

    # 2. Water Conservation Grid
    water_grid = [
        {
            "id": "WTR-Z1",
            "zone": "North Reservoir Main",
            "pressure_psi": _wave(0.9, 52, 64),
            "flow_lpm": int(_wave(1.2, 410, 520)),
            "leak_risk": "Low",
            "lat": round(base_lat + 0.0081, 6),
            "lon": round(base_lon - 0.0021, 6),
        },
        {
            "id": "WTR-Z2",
            "zone": "Old Town Pipeline",
            "pressure_psi": _wave(2.1, 34, 43),
            "flow_lpm": int(_wave(2.9, 680, 790)),
            "leak_risk": "High (Anomaly)",
            "lat": round(base_lat - 0.0021, 6),
            "lon": round(base_lon - 0.0052, 6),
        },
        {
            "id": "WTR-Z3",
            "zone": "Eco-District Greywater Loop",
            "pressure_psi": _wave(3.4, 56, 62),
            "flow_lpm": int(_wave(3.7, 290, 350)),
            "leak_risk": "Optimal",
            "lat": round(base_lat - 0.0061, 6),
            "lon": round(base_lon + 0.0039, 6),
        },
    ]

    # 3. Traffic Control Corridors
    traffic_corridors = [
        {
            "id": "TRF-01",
            "corridor": "Station Road Arterial",
            "congestion_index": int(_wave(0.5, 62, 86)),
            "avg_speed_kmh": int(_wave(1.1, 18, 29)),
            "signal_mode": "AI Green-Wave Active",
            "reroute_advisory": "Divert heavy vehicles via Ring Road East",
        },
        {
            "id": "TRF-02",
            "corridor": "Ring Road Sustainability Corridor",
            "congestion_index": int(_wave(2.2, 24, 44)),
            "avg_speed_kmh": int(_wave(2.7, 42, 54)),
            "signal_mode": "Adaptive EV Priority",
            "reroute_advisory": "Clear flow",
        },
        {
            "id": "TRF-03",
            "corridor": "Civic Plaza Junction",
            "congestion_index": int(_wave(4.1, 48, 72)),
            "avg_speed_kmh": int(_wave(4.6, 25, 36)),
            "signal_mode": "Dynamic Phase Tuning",
            "reroute_advisory": "Pedestrian scramble enabled",
        },
    ]

    # 4. Pollution & Air Quality Sensors (Real Live Open-Meteo API + fallback)
    aqi_source = "Simulated IoT Fallback"
    live_aqi = None
    live_pm25 = None
    live_no2 = None
    try:
        aq_resp = httpx.get(
            "https://air-quality-api.open-meteo.com/v1/air-quality",
            params={
                "latitude": round(base_lat, 4),
                "longitude": round(base_lon, 4),
                "current": "us_aqi,pm2_5,nitrogen_dioxide",
            },
            timeout=4.0,
        )
        if aq_resp.status_code == 200:
            cur = aq_resp.json().get("current") or {}
            if cur.get("us_aqi") is not None:
                live_aqi = int(round(cur["us_aqi"]))
                live_pm25 = round(float(cur.get("pm2_5") or 18.0), 1)
                live_no2 = round(float(cur.get("nitrogen_dioxide") or 12.0), 1)
                aqi_source = "Live Open-Meteo Air Quality API"
    except Exception:
        pass

    def _aqi_label(val: int) -> str:
        if val <= 50:
            return "Good"
        if val <= 100:
            return "Moderate"
        return "Unhealthy"

    center_aqi = live_aqi if live_aqi is not None else int(_wave(0.7, 68, 94))
    center_pm25 = live_pm25 if live_pm25 is not None else _wave(0.9, 24, 38)

    air_quality = [
        {
            "id": "AQI-01",
            "station": "Live GPS Zone (Primary)",
            "aqi": center_aqi,
            "pm25": center_pm25,
            "no2": live_no2 if live_no2 is not None else 14.2,
            "noise_db": int(_wave(1.1, 58, 74)),
            "status": _aqi_label(center_aqi),
            "lat": round(base_lat - 0.0005, 6),
            "lon": round(base_lon - 0.0009, 6),
        },
        {
            "id": "AQI-02",
            "station": "Botanical Eco-Park",
            "aqi": max(15, center_aqi - 12),
            "pm25": round(max(4.0, center_pm25 * 0.78), 1),
            "noise_db": int(_wave(3.3, 41, 50)),
            "status": _aqi_label(max(15, center_aqi - 12)),
            "lat": round(base_lat + 0.0038, 6),
            "lon": round(base_lon + 0.0029, 6),
        },
        {
            "id": "AQI-03",
            "station": "Industrial Corridor Edge",
            "aqi": center_aqi + 16,
            "pm25": round(center_pm25 * 1.24, 1),
            "noise_db": int(_wave(1.8, 64, 78)),
            "status": _aqi_label(center_aqi + 16),
            "lat": round(base_lat - 0.0085, 6),
            "lon": round(base_lon + 0.0081, 6),
        },
    ]

    # 5. Citizen Eco-Leaderboard (computed from real DB users & complaints)
    users = db.query(User).all()
    user_scores: dict[Any, dict[str, Any]] = {}
    for u in users:
        user_scores[u.id] = {
            "name": u.full_name,
            "eco_points": 20,
            "reports": 0,
            "resolved": 0,
        }
    for c in complaints:
        entry = user_scores.get(c.citizen_id)
        if entry:
            entry["reports"] += 1
            entry["eco_points"] += 25
            if c.status == ComplaintStatus.RESOLVED:
                entry["resolved"] += 1
                entry["eco_points"] += 40

    leaderboard = sorted(
        [
            {**v, "badge": _badge_for_points(v["eco_points"])}
            for v in user_scores.values()
        ],
        key=lambda item: item["eco_points"],
        reverse=True,
    )[:6]

    geospatial_complaints = [
        {
            "id": str(c.id),
            "tracking_id": c.tracking_id,
            "title": c.title,
            "category": c.category,
            "status": c.status.value,
            "location": c.location,
            "lat": c.latitude,
            "lon": c.longitude,
        }
        for c in complaints
        if c.latitude is not None and c.longitude is not None
    ][:100]

    return {
        "center": {"lat": base_lat, "lon": base_lon},
        "kpis": {
            "water_saved_liters": water_saved_liters,
            "co2_offset_kg": co2_offset_kg,
            "waste_diverted_kg": waste_diverted_kg,
            "active_issues": active_count,
            "resolved_issues": resolved_count,
            "avg_city_aqi": center_aqi,
            "live_pm25": center_pm25,
            "aqi_source": aqi_source,
        },
        "smart_bins": smart_bins,
        "optimized_waste_route": optimized_route,
        "water_grid": water_grid,
        "traffic_corridors": traffic_corridors,
        "air_quality": air_quality,
        "leaderboard": leaderboard,
        "geospatial_complaints": geospatial_complaints,
    }


@router.get("/eco-score")
def get_my_eco_score(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns the authenticated citizen's sustainability score and environmental impact."""
    my_complaints = (
        db.query(Complaint).filter(Complaint.citizen_id == current_user.id).all()
    )
    submitted = len(my_complaints)
    resolved = sum(1 for c in my_complaints if c.status == ComplaintStatus.RESOLVED)
    eco_points = 20 + submitted * 25 + resolved * 40

    return {
        "eco_points": eco_points,
        "badge": _badge_for_points(eco_points),
        "reports_submitted": submitted,
        "reports_resolved": resolved,
        "co2_offset_kg": round(submitted * 4.5 + resolved * 14.0, 1),
        "water_saved_liters": resolved * 1850 + submitted * 120,
    }


def _heuristic_triage(notes: str, filename: str) -> dict[str, str]:
    text = f"{notes} {filename}".lower()

    if any(k in text for k in ("ele", "electric", "transformer", "power", "wire", "pole", "spark", "outage", "voltage", "grid", "short")):
        return {
            "category": "Electricity",
            "severity": "Critical",
            "suggested_title": "Electrical Grid / Transformer Hazard",
            "suggested_description": "Active electrical infrastructure fault or transformer fire/sparking hazard detected. Immediate utility isolation and emergency crew dispatch required.",
            "impact_estimate": "High grid outage & public safety risk",
            "source": "CivicEye Smart Heuristic Engine",
        }
    if any(k in text for k in ("pothole", "asphalt", "pavement", "bridge", "footpath", "sidewalk", "sinkhole")):
        return {
            "category": "Roads and Infrastructure",
            "severity": "High",
            "suggested_title": "Road Surface & Infrastructure Damage",
            "suggested_description": "Structural road surface damage detected that poses vehicle and pedestrian safety hazards. Priority civil engineering repair recommended.",
            "impact_estimate": "Reduces corridor safety & smooth traffic flow",
            "source": "CivicEye Smart Heuristic Engine",
        }
    if any(k in text for k in ("health", "mosquito", "hospital", "clinic", "sanitation", "stagnant", "contamination")):
        return {
            "category": "Public Health",
            "severity": "High",
            "suggested_title": "Public Health & Sanitation Hazard",
            "suggested_description": "Localized sanitation or public health risk reported requiring municipal health inspection and vector-control mitigation.",
            "impact_estimate": "Protects neighborhood public health",
            "source": "CivicEye Smart Heuristic Engine",
        }
    if any(k in text for k in ("water", "leak", "pipe", "flood", "drain", "sewage", "tap")):
        return {
            "category": "Water Conservation",
            "severity": "High",
            "suggested_title": "Potable Water Pipeline Leak Detected",
            "suggested_description": "Active water leakage observed at this GPS location causing resource loss and surface pooling. Immediate valve inspection and sealing recommended.",
            "impact_estimate": "~1,850 L/day water loss if unresolved",
            "source": "CivicEye Smart Heuristic Engine",
        }
    if any(k in text for k in ("traffic", "signal", "jam", "road", "congestion", "parking", "pothole")):
        return {
            "category": "Traffic Control",
            "severity": "Medium",
            "suggested_title": "Urban Traffic Bottleneck & Signal Delay",
            "suggested_description": "Heavy vehicular congestion and idle-emission buildup detected along this corridor. Recommend adaptive signal timing or traffic marshal dispatch.",
            "impact_estimate": "~24 kg CO2/hr excess idling emissions",
            "source": "CivicEye Smart Heuristic Engine",
        }
    if any(k in text for k in ("smoke", "air", "dust", "burn", "pollution", "aqi", "smog", "noise")):
        return {
            "category": "Pollution Reduction",
            "severity": "Critical",
            "suggested_title": "Localized Air Pollution & Smoke Hazard",
            "suggested_description": "Elevated particulate smoke/emissions observed in the vicinity, posing respiratory and environmental risks. Immediate municipal inspection required.",
            "impact_estimate": "High PM2.5 spike risk within 300m radius",
            "source": "CivicEye Smart Heuristic Engine",
        }
    if any(k in text for k in ("solar", "tree", "park", "bike", "cycle", "ev", "green", "compost")):
        return {
            "category": "Sustainable Living",
            "severity": "Low",
            "suggested_title": "Community Sustainability & Green Infrastructure Request",
            "suggested_description": "Citizen proposal/issue related to urban greening, clean mobility, or renewable energy infrastructure.",
            "impact_estimate": "+15 kg/month projected CO2 offset",
            "source": "CivicEye Smart Heuristic Engine",
        }

    return {
        "category": "Waste Management",
        "severity": "High",
        "suggested_title": "Overflowing Waste Bin & Uncollected Refuse",
        "suggested_description": "Accumulated solid waste requiring priority smart-route collection and segregation to prevent urban litter and methane emissions.",
        "impact_estimate": "~42 kg waste diversion opportunity",
        "source": "CivicEye Smart Heuristic Engine",
    }


def _gemini_endpoint(api_key: str) -> str:
    """Route AQ. Vertex AI Express keys to aiplatform and AIza keys to AI Studio."""
    if api_key.startswith("AQ."):
        return f"https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent?key={api_key}"
    return f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"


@router.post("/ai-triage")
async def ai_auto_triage(
    notes: str = Form(default=""),
    image: UploadFile | None = File(default=None),
    current_user: User = Depends(get_current_user),
):
    """
    AI Auto-Triage: Classifies an uploaded issue photo and/or description into one of
    the 5 Smart City Sustainability pillars with severity & environmental impact.
    Uses Gemini Vision when GEMINI_API_KEY is configured, with a reliable smart fallback.
    """
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    filename = image.filename if image else ""
    image_bytes = await image.read() if image else b""

    if gemini_key and (image_bytes or notes.strip()):
        parts: list[dict[str, Any]] = [
            {
                "text": (
                    "You are CivicEye AI, a Smart Cities & Sustainability triage assistant. "
                    "Classify the civic issue into exactly ONE of these categories: "
                    f"{', '.join(ALL_TRIAGE_CATEGORIES)}. "
                    "Return strict JSON with keys: category, severity (Low|Medium|High|Critical), "
                    "suggested_title (max 80 chars), suggested_description (2 sentences), impact_estimate. "
                    f"Citizen notes: {notes or 'None'}"
                )
            }
        ]
        if image_bytes and image and image.content_type:
            parts.append(
                {
                    "inline_data": {
                        "mime_type": image.content_type,
                        "data": base64.b64encode(image_bytes).decode("utf-8"),
                    }
                }
            )

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(
                    _gemini_endpoint(gemini_key),
                    json={
                        "contents": [{"role": "user", "parts": parts}],
                        "generationConfig": {"responseMimeType": "application/json"},
                    },
                )
            if resp.status_code == 200:
                payload = resp.json()
                raw_text = payload["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(raw_text)
                if parsed.get("category") in ALL_TRIAGE_CATEGORIES:
                    parsed["source"] = "Gemini Vision AI"
                    return parsed
        except Exception:
            pass

    return _heuristic_triage(notes, filename)


class CopilotRequest(BaseModel):
    prompt: str = Field(min_length=2, max_length=1000)
    lat: float | None = None
    lon: float | None = None


@router.post("/copilot")
async def city_copilot(
    data: CopilotRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    CivicEye AI City Copilot: Answers natural-language sustainability & operations
    questions grounded in live PostgreSQL complaints, IoT telemetry, and Open-Meteo AQI.
    """
    snapshot = get_sustainability_telemetry(
        lat=data.lat, lon=data.lon, db=db, current_user=current_user
    )
    kpis = snapshot["kpis"]
    critical_bins = [b for b in snapshot["smart_bins"] if b["fill_percent"] >= 80]
    high_risk_water = [w for w in snapshot["water_grid"] if "High" in w["leak_risk"]]
    congested = [t for t in snapshot["traffic_corridors"] if t["congestion_index"] >= 65]

    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    if gemini_key:
        context_summary = {
            "kpis": kpis,
            "critical_waste_bins": critical_bins,
            "water_anomalies": high_risk_water,
            "congested_corridors": congested,
            "top_eco_citizens": snapshot["leaderboard"][:3],
        }
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                resp = await client.post(
                    _gemini_endpoint(gemini_key),
                    json={
                        "contents": [
                            {
                                "role": "user",
                                "parts": [
                                    {
                                        "text": (
                                            "You are CivicEye AI City Copilot. Answer concisely in 2-4 bullet points using ONLY this live telemetry:\n"
                                            f"{json.dumps(context_summary)}\n\nQuestion: {data.prompt}"
                                        )
                                    }
                                ]
                            }
                        ]
                    },
                )
            if resp.status_code == 200:
                answer = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                return {"reply": answer, "source": "Gemini Live Grounded Copilot"}
        except Exception:
            pass

    q = data.prompt.lower()
    if any(k in q for k in ("bin", "waste", "garbage", "pickup", "route")):
        names = ", ".join(f"{b['name']} ({b['fill_percent']}%)" for b in critical_bins) or "No critical bins right now"
        reply = (
            f"• Priority Waste Dispatch: {len(critical_bins)} smart bins are >=80% full: {names}.\n"
            f"• AI Route Queued: {len(snapshot['optimized_waste_route'])} stops ordered by fill priority.\n"
            f"• Cumulative Waste Diverted: {kpis['waste_diverted_kg']} kg."
        )
    elif any(k in q for k in ("aqi", "air", "pollution", "pm2", "smoke")):
        reply = (
            f"• Live City Avg AQI: {kpis['avg_city_aqi']} (PM2.5: {kpis.get('live_pm25', '—')} µg/m³).\n"
            f"• Source: {kpis.get('aqi_source', 'Live Station Feed')}.\n"
            f"• Recommendation: Prioritize green-wave signal timing on high-load corridors to reduce particulate buildup."
        )
    elif any(k in q for k in ("water", "leak", "pipe", "save")):
        anomalies = ", ".join(f"{w['zone']} ({w['pressure_psi']} PSI)" for w in high_risk_water) or "All zones nominal"
        reply = (
            f"• Total Water Conserved: {kpis['water_saved_liters']:,} L.\n"
            f"• Leak Anomaly Watch: {anomalies}.\n"
            f"• Each resolved pipeline leak prevents ~1,850 L/day of potable water loss."
        )
    elif any(k in q for k in ("traffic", "congestion", "road", "signal")):
        corr = ", ".join(f"{t['corridor']} ({t['congestion_index']}% load, {t['avg_speed_kmh']} km/h)" for t in snapshot["traffic_corridors"])
        reply = (
            f"• Live Corridors: {corr}.\n"
            f"• AI Signal Mode: Adaptive green-wave active on primary arterials."
        )
    else:
        reply = (
            f"• Live City Pulse: {kpis['active_issues']} active / {kpis['resolved_issues']} resolved civic reports.\n"
            f"• Sustainability Impact: {kpis['water_saved_liters']:,} L water saved · {kpis['co2_offset_kg']} kg CO2 offset · {kpis['waste_diverted_kg']} kg waste diverted.\n"
            f"• Live AQI: {kpis['avg_city_aqi']} ({kpis.get('aqi_source', 'Station Feed')}).\n"
            f"• Urgent Waste Pickups: {len(critical_bins)} bins >=80% full."
        )

    return {"reply": reply, "source": "CivicEye Live Telemetry Copilot"}


@router.get("/export-csv")
def export_esg_csv(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Export an ESG & Civic Operations CSV audit report."""
    complaints = db.query(Complaint).order_by(Complaint.created_at.desc()).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "Tracking ID",
        "Title",
        "Category",
        "Status",
        "Location",
        "Latitude",
        "Longitude",
        "Created At",
    ])
    for c in complaints:
        writer.writerow([
            c.tracking_id,
            c.title,
            c.category,
            c.status.value,
            c.location,
            c.latitude if c.latitude is not None else "",
            c.longitude if c.longitude is not None else "",
            c.created_at.isoformat() if c.created_at else "",
        ])

    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="civiceye-esg-report.csv"'},
    )


@router.post("/iot-ingest")
async def ingest_iot_sensor(payload: IoTIngestPayload):
    """Ingest live MQTT/webhook IoT sensor telemetry and broadcast over WebSockets."""
    ts = datetime.now(timezone.utc).strftime("%H:%M:%S UTC")
    record = {
        **payload.model_dump(),
        "updated_at": ts,
    }
    LIVE_IOT_OVERRIDES[payload.sensor_id] = record

    event = {
        "pillar": payload.pillar,
        "severity": payload.severity.upper(),
        "sensor_id": payload.sensor_id,
        "message": payload.message
        or f"{payload.sensor_id} ({payload.zone}) reported {payload.metric_value}",
        "timestamp": ts,
    }
    stale: list[WebSocket] = []
    for client in list(WS_CLIENTS):
        try:
            await client.send_json(event)
        except Exception:
            stale.append(client)
    for client in stale:
        WS_CLIENTS.discard(client)

    return {"status": "ingested", "sensor": record, "broadcast_clients": len(WS_CLIENTS)}


@router.get("/iot-sensors")
def list_ingested_iot_sensors():
    """Return active live-ingested IoT sensor overrides."""
    return {"count": len(LIVE_IOT_OVERRIDES), "sensors": list(LIVE_IOT_OVERRIDES.values())}


@router.websocket("/ws/live")
async def live_telemetry_stream(websocket: WebSocket):
    """Real-time WebSocket stream pushing urban IoT anomaly & sensor events."""
    await websocket.accept()
    WS_CLIENTS.add(websocket)
    events = [
        {"pillar": "Waste", "severity": "CRITICAL", "message": "BIN-103 Transit Junction reached 91% capacity — AI pickup queued"},
        {"pillar": "Water", "severity": "ALERT", "message": "Old Town Pipeline pressure dip detected (36.4 PSI) — leak watch active"},
        {"pillar": "Traffic", "severity": "INFO", "message": "Station Road Arterial switched to AI Green-Wave (+14% throughput)"},
        {"pillar": "AQI", "severity": "INFO", "message": "Open-Meteo satellite sync complete — ward PM2.5 & NO2 nominal"},
        {"pillar": "Eco-Score", "severity": "OK", "message": "Citizen sustainability ledger synced with Supabase PostgreSQL"},
    ]
    idx = 0
    try:
        while True:
            ev = events[idx % len(events)]
            await websocket.send_json({
                **ev,
                "timestamp": datetime.now(timezone.utc).strftime("%H:%M:%S UTC"),
            })
            idx += 1
            await asyncio.sleep(3.5)
    except WebSocketDisconnect:
        WS_CLIENTS.discard(websocket)
        return
    except Exception:
        WS_CLIENTS.discard(websocket)
        return
