
from uuid import UUID
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict

from app.models import ComplaintStatus


class ComplaintCreate(BaseModel):
    title: str = Field(min_length=5, max_length=200)
    description: str = Field(min_length=10, max_length=5000)
    category: str = Field(min_length=2, max_length=100)
    location: str = Field(min_length=3, max_length=500)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class ComplaintResponse(BaseModel):
    id: UUID
    tracking_id: str
    title: str
    description: str
    category: str
    location: str
    latitude: float | None
    longitude: float | None
    citizen_id: UUID
    department_id: UUID | None
    status: ComplaintStatus
    image_path: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ComplaintAssign(BaseModel):
    department_id: UUID


class ComplaintStatusUpdate(BaseModel):
    status: ComplaintStatus
    note: str | None = Field(default=None, max_length=1000)


class DepartmentResponse(BaseModel):
    id: UUID
    name: str
    description: str | None

    model_config = ConfigDict(from_attributes=True)
