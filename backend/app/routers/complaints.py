
import logging
import math
import uuid
from pathlib import Path
from datetime import datetime, timezone, timedelta
from difflib import SequenceMatcher

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    status,
    UploadFile,
    File,
    Form,
)
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, get_admin_user
from app.models import (
    Complaint,
    ComplaintStatus,
    ComplaintStatusHistory,
    Department,
    User,
)
from app.schemas_complaint import (
    ComplaintCreate,
    ComplaintResponse,
    ComplaintAssign,
    ComplaintStatusUpdate,
)

router = APIRouter(
    prefix="/api/v1/complaints",
    tags=["Complaints"]
)

# --------------------------------------------------
# IMAGE UPLOAD CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parents[2]
UPLOAD_DIR = BASE_DIR / "uploads" / "complaints"

MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5 MB

ALLOWED_IMAGE_TYPES = {
    "jpeg": {
        "extension": ".jpg",
        "mime": "image/jpeg"
    },
    "png": {
        "extension": ".png",
        "mime": "image/png"
    },
    "webp": {
        "extension": ".webp",
        "mime": "image/webp"
    }
}


def validate_image(content: bytes):
    """Validate image content using its actual file signature."""

    if content.startswith(b"\xff\xd8\xff"):
        return ALLOWED_IMAGE_TYPES["jpeg"]

    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return ALLOWED_IMAGE_TYPES["png"]

    if (
        len(content) >= 12
        and content.startswith(b"RIFF")
        and content[8:12] == b"WEBP"
    ):
        return ALLOWED_IMAGE_TYPES["webp"]

    raise HTTPException(
        status_code=400,
        detail="Invalid image. Only JPG, PNG and WEBP images are allowed."
    )


# --------------------------------------------------
# CITIZEN: SUBMIT COMPLAINT (EXISTING JSON ENDPOINT)
# --------------------------------------------------

@router.post(
    "/",
    response_model=ComplaintResponse,
    status_code=status.HTTP_201_CREATED
)
def submit_complaint(
    data: ComplaintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    tracking_id = (
        f"CP-{datetime.now(timezone.utc).year}-"
        f"{uuid.uuid4().hex[:8].upper()}"
    )

    new_complaint = Complaint(
        id=uuid.uuid4(),
        tracking_id=tracking_id,
        title=data.title,
        description=data.description,
        category=data.category,
        location=data.location,
        latitude=data.latitude,
        longitude=data.longitude,
        citizen_id=current_user.id,
        status=ComplaintStatus.SUBMITTED
    )

    try:
        db.add(new_complaint)
        db.commit()
        db.refresh(new_complaint)
        return new_complaint

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not submit complaint"
        )


# --------------------------------------------------
# CITIZEN: SUBMIT COMPLAINT WITH IMAGE
# --------------------------------------------------

@router.post(
    "/with-image",
    response_model=ComplaintResponse,
    status_code=status.HTTP_201_CREATED
)
async def submit_complaint_with_image(
    title: str = Form(..., min_length=5, max_length=200),
    description: str = Form(..., min_length=10, max_length=5000),
    category: str = Form(..., min_length=2, max_length=100),
    location: str = Form(..., min_length=3, max_length=500),
    latitude: float | None = Form(default=None, ge=-90, le=90),
    longitude: float | None = Form(default=None, ge=-180, le=180),
    image: UploadFile | None = File(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    image_path = None
    saved_file = None

    try:
        # Save and validate the optional image
        if image is not None:
            content = await image.read(MAX_IMAGE_SIZE + 1)

            if not content:
                raise HTTPException(
                    status_code=400,
                    detail="Uploaded image is empty."
                )

            if len(content) > MAX_IMAGE_SIZE:
                raise HTTPException(
                    status_code=413,
                    detail="Image size must not exceed 5 MB."
                )

            image_type = validate_image(content)

            UPLOAD_DIR.mkdir(
                parents=True,
                exist_ok=True
            )

            filename = (
                f"{uuid.uuid4().hex}"
                f"{image_type['extension']}"
            )

            saved_file = UPLOAD_DIR / filename

            saved_file.write_bytes(content)

            # Relative path served through the /uploads static mount
            image_path = f"complaints/{filename}"

        tracking_id = (
            f"CP-{datetime.now(timezone.utc).year}-"
            f"{uuid.uuid4().hex[:8].upper()}"
        )

        new_complaint = Complaint(
            id=uuid.uuid4(),
            tracking_id=tracking_id,
            title=title,
            description=description,
            category=category,
            location=location,
            latitude=latitude,
            longitude=longitude,
            citizen_id=current_user.id,
            status=ComplaintStatus.SUBMITTED,
            image_path=image_path
        )

        db.add(new_complaint)
        db.commit()
        db.refresh(new_complaint)

        return new_complaint

    except HTTPException:
        db.rollback()

        if saved_file and saved_file.exists():
            saved_file.unlink()

        raise

    except Exception as exc:
        db.rollback()
        logging.getLogger(__name__).exception("submit_complaint_with_image failed")

        if saved_file and saved_file.exists():
            saved_file.unlink()

        raise HTTPException(
            status_code=500,
            detail=f"Could not submit complaint with image: {type(exc).__name__}"
        )

    finally:
        if image is not None:
            await image.close()


# --------------------------------------------------
# CITIZEN: VIEW MY COMPLAINTS
# --------------------------------------------------

@router.get("/my", response_model=list[ComplaintResponse])
def get_my_complaints(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return (
        db.query(Complaint)
        .filter(Complaint.citizen_id == current_user.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )


# --------------------------------------------------
# CITIZEN: TRACK COMPLAINT
# --------------------------------------------------

@router.get("/track/{tracking_id}", response_model=ComplaintResponse)
def track_complaint(
    tracking_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    complaint = (
        db.query(Complaint)
        .filter(
            Complaint.tracking_id == tracking_id,
            Complaint.citizen_id == current_user.id
        )
        .first()
    )

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found"
        )

    return complaint


# --------------------------------------------------
# ADMIN: VIEW ALL COMPLAINTS
# --------------------------------------------------

@router.get("/admin/all", response_model=list[ComplaintResponse])
def get_all_complaints(
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    return (
        db.query(Complaint)
        .order_by(Complaint.created_at.desc())
        .all()
    )


# --------------------------------------------------
# ADMIN: ASSIGN DEPARTMENT
# --------------------------------------------------

@router.patch("/admin/{complaint_id}/assign")
def assign_department(
    complaint_id: uuid.UUID,
    data: ComplaintAssign,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    complaint = (
        db.query(Complaint)
        .filter(Complaint.id == complaint_id)
        .first()
    )

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found"
        )

    department = (
        db.query(Department)
        .filter(Department.id == data.department_id)
        .first()
    )

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    old_status = complaint.status

    complaint.department_id = department.id
    complaint.status = ComplaintStatus.ASSIGNED

    if old_status != ComplaintStatus.ASSIGNED:
        db.add(ComplaintStatusHistory(
            complaint_id=complaint.id,
            old_status=old_status.value,
            new_status=ComplaintStatus.ASSIGNED.value,
            changed_by=admin.id,
            note=f"Assigned to {department.name}"
        ))

    db.commit()
    db.refresh(complaint)

    return {
        "message": "Department assigned successfully",
        "tracking_id": complaint.tracking_id,
        "department": department.name,
        "status": complaint.status.value
    }


# --------------------------------------------------
# ADMIN: UPDATE COMPLAINT STATUS
# --------------------------------------------------

@router.patch("/admin/{complaint_id}/status")
def update_complaint_status(
    complaint_id: uuid.UUID,
    data: ComplaintStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    complaint = (
        db.query(Complaint)
        .filter(Complaint.id == complaint_id)
        .first()
    )

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found"
        )

    old_status = complaint.status
    complaint.status = data.status

    db.add(ComplaintStatusHistory(
        complaint_id=complaint.id,
        old_status=old_status.value,
        new_status=data.status.value,
        changed_by=admin.id,
        note=data.note
    ))

    db.commit()
    db.refresh(complaint)

    return {
        "message": "Complaint status updated successfully",
        "tracking_id": complaint.tracking_id,
        "old_status": old_status.value,
        "new_status": complaint.status.value
    }


# --------------------------------------------------
# AI-ASSISTED DUPLICATE COMPLAINT DETECTION
# --------------------------------------------------

def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between GPS coordinates in meters."""

    earth_radius = 6371000

    lat1, lon1, lat2, lon2 = map(
        math.radians,
        [lat1, lon1, lat2, lon2]
    )

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1)
        * math.cos(lat2)
        * math.sin(dlon / 2) ** 2
    )

    return earth_radius * 2 * math.atan2(
        math.sqrt(a),
        math.sqrt(1 - a)
    )


@router.get("/check-duplicates")
def check_duplicate_complaints(
    title: str = Query(min_length=5, max_length=200),
    description: str = Query(min_length=10, max_length=5000),
    category: str = Query(min_length=2, max_length=100),
    latitude: float | None = Query(default=None, ge=-90, le=90),
    longitude: float | None = Query(default=None, ge=-180, le=180),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Find potentially duplicate complaints.
    Suggestions are advisory and require human review.
    """

    cutoff_date = datetime.now(timezone.utc) - timedelta(days=90)

    recent_complaints = (
        db.query(Complaint)
        .filter(
            Complaint.created_at >= cutoff_date,
            Complaint.status.notin_([ComplaintStatus.RESOLVED, ComplaintStatus.REJECTED]),
        )
        .order_by(Complaint.created_at.desc())
        .limit(500)
        .all()
    )

    new_text = f"{title} {description}".lower().strip()
    possible_duplicates = []

    tfidf_scores: list[float] = [0.0] * len(recent_complaints)
    if recent_complaints:
        try:
            from sklearn.feature_extraction.text import TfidfVectorizer
            from sklearn.metrics.pairwise import cosine_similarity

            corpus = [new_text] + [
                f"{c.title} {c.description}".lower().strip() for c in recent_complaints
            ]
            matrix = TfidfVectorizer(stop_words="english").fit_transform(corpus)
            sims = cosine_similarity(matrix[0:1], matrix[1:]).flatten()
            tfidf_scores = [float(s) for s in sims]
        except Exception:
            pass

    for idx, complaint in enumerate(recent_complaints):

        existing_text = (
            f"{complaint.title} {complaint.description}"
        ).lower().strip()

        seq_ratio = SequenceMatcher(
            None,
            new_text,
            existing_text
        ).ratio()
        similarity = max(seq_ratio, tfidf_scores[idx])

        same_category = (
            complaint.category.strip().lower()
            == category.strip().lower()
        )

        distance = None

        if (
            latitude is not None
            and longitude is not None
            and complaint.latitude is not None
            and complaint.longitude is not None
        ):
            distance = calculate_distance(
                latitude,
                longitude,
                complaint.latitude,
                complaint.longitude
            )
            if distance > 2000:
                continue

        nearby_same_category = (
            same_category
            and distance is not None
            and distance <= 250
        )

        if similarity >= 0.55 or nearby_same_category:

            reasons = []

            if similarity >= 0.55:
                reasons.append("Similar complaint description")

            if nearby_same_category:
                reasons.append(
                    "Same category and within 250 meters"
                )

            possible_duplicates.append({
                "tracking_id": complaint.tracking_id,
                "title": complaint.title,
                "category": complaint.category,
                "location": complaint.location,
                "status": complaint.status.value,
                "similarity_percentage": round(
                    similarity * 100, 2
                ),
                "distance_meters": (
                    round(distance, 2)
                    if distance is not None else None
                ),
                "reasons": reasons
            })

    possible_duplicates.sort(
        key=lambda item: item["similarity_percentage"],
        reverse=True
    )

    return {
        "possible_duplicates_found": len(possible_duplicates) > 0,
        "total_matches": len(possible_duplicates),
        "requires_admin_review": len(possible_duplicates) > 0,
        "matches": possible_duplicates[:10]
    }
