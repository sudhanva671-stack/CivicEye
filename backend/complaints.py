
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Complaint, ComplaintStatus, User
from app.schemas_complaint import ComplaintCreate, ComplaintResponse

router = APIRouter(
    prefix="/api/v1/complaints",
    tags=["Complaints"]
)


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
    tracking_id = f"CP-{datetime.now(timezone.utc).year}-{uuid.uuid4().hex[:8].upper()}"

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
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not submit complaint"
        )


@router.get("/my", response_model=list[ComplaintResponse])
def get_my_complaints(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    complaints = (
        db.query(Complaint)
        .filter(Complaint.citizen_id == current_user.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )

    return complaints
