from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.dependencies import get_current_user
from app.main import app
from app.models import User


def _get_test_user() -> User:
    db = SessionLocal()
    try:
        user = db.query(User).first()
        assert user is not None, "Expected at least one user in database"
        return user
    finally:
        db.close()


def test_health_endpoint():
    client = TestClient(app)
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json().get("status") == "healthy"


def test_iot_ingest_and_telemetry_override():
    user = _get_test_user()
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        client = TestClient(app)
        ingest = client.post(
            "/api/v1/sustainability/iot-ingest",
            json={
                "sensor_id": "BIN-105",
                "pillar": "Waste",
                "metric_value": 97,
                "zone": "University Gate Bin",
                "severity": "CRITICAL",
                "message": "Automated pytest sensor spike",
            },
        )
        assert ingest.status_code == 200
        assert ingest.json()["status"] == "ingested"

        sensors = client.get("/api/v1/sustainability/iot-sensors")
        assert sensors.status_code == 200
        assert sensors.json()["count"] >= 1

        tel = client.get("/api/v1/sustainability/telemetry?lat=12.9716&lon=77.5946")
        assert tel.status_code == 200
        bins = tel.json()["smart_bins"]
        bin_105 = next(b for b in bins if b["id"] == "BIN-105")
        assert bin_105["fill_percent"] == 97
        assert bin_105["status"] == "CRITICAL"
    finally:
        app.dependency_overrides.clear()


def test_eco_score_and_esg_export():
    user = _get_test_user()
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        client = TestClient(app)
        eco = client.get("/api/v1/sustainability/eco-score")
        assert eco.status_code == 200
        assert "eco_points" in eco.json()

        csv_res = client.get("/api/v1/sustainability/export-csv")
        assert csv_res.status_code == 200
        assert "Tracking ID,Title,Category,Status" in csv_res.text
    finally:
        app.dependency_overrides.clear()


def test_ai_triage_and_duplicate_check():
    user = _get_test_user()
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        client = TestClient(app)
        triage = client.post(
            "/api/v1/sustainability/ai-triage",
            data={"notes": "Overflowing garbage bin near bus stand"},
        )
        assert triage.status_code == 200
        assert triage.json()["category"] == "Waste Management"

        dup = client.get(
            "/api/v1/complaints/check-duplicates",
            params={
                "title": "Garbage overflow",
                "description": "Large overflowing waste bin on main street",
                "category": "Waste Management",
            },
        )
        assert dup.status_code == 200
        assert "possible_duplicates_found" in dup.json()
    finally:
        app.dependency_overrides.clear()
