
import uuid
from datetime import datetime

from pydantic import BaseModel, EmailStr, ConfigDict, Field


# Request body for registration
class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


# Request body for login
class UserLogin(BaseModel):
    email: EmailStr
    password: str


# User information returned by the API
class UserResponse(BaseModel):
    id: uuid.UUID
    name: str
    email: EmailStr
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Response returned after successful registration/login
class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
