from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import Admin, Client, SessionLocal
from app.security import ExpiredSignatureError, JWTError, decode_access_token

http_bearer = HTTPBearer(auto_error=True)


def get_session():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


def _decode_token_payload(credentials: HTTPAuthorizationCredentials) -> dict:
    token = credentials.credentials
    try:
        return decode_access_token(token)
    except ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expirado. Autentique-se novamente.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido ou malformado.",
            headers={"WWW-Authenticate": "Bearer"},
        )


def get_current_user_email(credentials: HTTPAuthorizationCredentials = Depends(http_bearer)) -> str:
    payload = _decode_token_payload(credentials)

    email: str | None = payload.get("sub")
    if not email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Identidade do usuário não encontrada no token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return email


def get_current_client(
    email: str = Depends(get_current_user_email),
    session: Session = Depends(get_session),
) -> Client | None:
    return session.query(Client).filter(Client.email == email).first()


def get_current_admin(
    credentials: HTTPAuthorizationCredentials = Depends(http_bearer),
    session: Session = Depends(get_session),
) -> Admin:
    payload = _decode_token_payload(credentials)

    email: str | None = payload.get("sub")
    role: str | None = payload.get("role")

    if not email or role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso restrito ao administrador do sistema.",
        )

    admin = (
        session.query(Admin)
        .filter(func.lower(Admin.email) == email.strip().lower())
        .first()
    )

    if not admin:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Administrador não encontrado no sistema.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrador não está apto a entrar no sistema.",
        )

    return admin
