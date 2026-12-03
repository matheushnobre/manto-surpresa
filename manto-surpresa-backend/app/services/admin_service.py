from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import Admin
from app.security import (
    ADMIN_ACCESS_TOKEN_EXPIRE_MINUTES,
    create_access_token,
    verify_password,
)


def authenticate_admin(email: str, password: str, session: Session) -> tuple[Admin, str]:
    normalized_email = email.strip().lower()
    admin = (
        session.query(Admin)
        .filter(func.lower(Admin.email) == normalized_email)
        .first()
    )

    if not admin or not verify_password(password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha inválidos.",
        )

    if not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrador não está apto a entrar no sistema.",
        )

    token = create_access_token(
        email=admin.email,
        role="admin",
        expires_minutes=ADMIN_ACCESS_TOKEN_EXPIRE_MINUTES,
    )
    return admin, token


def get_admin_eligibility_payload(admin: Admin) -> dict:
    return {
        "authorized": bool(admin.is_active),
        "can_enter": bool(admin.is_active),
        "email": admin.email,
        "message": (
            "Administrador apto a entrar no sistema."
            if admin.is_active
            else "Administrador não está apto a entrar no sistema."
        ),
    }
