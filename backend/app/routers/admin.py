
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.models import (
    User,
    Complaint,
    ComplaintStatus,
    ComplaintStatusHistory,
    Department,
)
from app.schemas_complaint import ComplaintResponse

router = APIRouter(
    prefix="/api/v1/admin",
    tags=["Administrator"]
)


# Request and response schemas

class DepartmentCreate(BaseModel):
    name: str
    description: str | None = None


class DepartmentResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DepartmentAssign(BaseModel):
    department_id: uuid.UUID


class ComplaintStatusUpdate(BaseModel):
    status: ComplaintStatus
    note: str | None = None


# 1. View all complaints

@router.get("/complaints", response_model=list[ComplaintResponse])
def get_all_complaints(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    return (
        db.query(Complaint)
        .order_by(Complaint.created_at.desc())
        .all()
    )


# 2. Create a department

@router.post(
    "/departments",
    response_model=DepartmentResponse,
    status_code=status.HTTP_201_CREATED
)
def create_department(
    data: DepartmentCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    existing = db.query(Department).filter(
        Department.name == data.name
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Department already exists"
        )

    department = Department(
        id=uuid.uuid4(),
        name=data.name,
        description=data.description
    )

    db.add(department)
    db.commit()
    db.refresh(department)

    return department


# 3. View all departments

@router.get(
    "/departments",
    response_model=list[DepartmentResponse]
)
def get_departments(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    return db.query(Department).order_by(Department.name).all()


# 4. Assign a complaint to a department

@router.patch(
    "/complaints/{complaint_id}/assign",
    response_model=ComplaintResponse
)
def assign_complaint(
    complaint_id: uuid.UUID,
    data: DepartmentAssign,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    complaint = db.query(Complaint).filter(
        Complaint.id == complaint_id
    ).first()

    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    department = db.query(Department).filter(
        Department.id == data.department_id
    ).first()

    if not department:
        raise HTTPException(status_code=404, detail="Department not found")

    old_status = complaint.status
    complaint.department_id = department.id
    complaint.status = ComplaintStatus.ASSIGNED

    if old_status != ComplaintStatus.ASSIGNED:
        history = ComplaintStatusHistory(
            id=uuid.uuid4(),
            complaint_id=complaint.id,
            old_status=old_status.value,
            new_status=ComplaintStatus.ASSIGNED.value,
            changed_by=admin.id,
            note=f"Assigned to {department.name}"
        )
        db.add(history)

    db.commit()
    db.refresh(complaint)

    return complaint


# 5. Update complaint status

@router.patch(
    "/complaints/{complaint_id}/status",
    response_model=ComplaintResponse
)
def update_complaint_status(
    complaint_id: uuid.UUID,
    data: ComplaintStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    complaint = db.query(Complaint).filter(
        Complaint.id == complaint_id
    ).first()

    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    old_status = complaint.status

    if old_status != data.status:
        complaint.status = data.status

        history = ComplaintStatusHistory(
            id=uuid.uuid4(),
            complaint_id=complaint.id,
            old_status=old_status.value,
            new_status=data.status.value,
            changed_by=admin.id,
            note=data.note
        )
        db.add(history)

    db.commit()
    db.refresh(complaint)

    return complaint
