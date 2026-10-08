"""Xac thuc JWT do Spring Boot cap (HS256, dung chung JWT_SECRET)."""
import base64
import os
from dataclasses import dataclass

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

# Phai trung voi app.jwt.secret ben backend (chuoi Base64)
JWT_SECRET = os.getenv(
    "JWT_SECRET",
    "ZG9sdGhwdC10aWV1LWx1YW4tY2h1eWVuLW5nYW5oLXNlY3JldC1rZXktMjAyNg==",
)
_KEY = base64.b64decode(JWT_SECRET)

_bearer = HTTPBearer(auto_error=False)


@dataclass
class CurrentUser:
    id: int
    email: str
    role: str


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> CurrentUser:
    if credentials is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Vui lòng đăng nhập")
    try:
        payload = jwt.decode(credentials.credentials, _KEY, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Phiên đăng nhập đã hết hạn")
    except jwt.InvalidTokenError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token không hợp lệ")

    return CurrentUser(id=int(payload["sub"]), email=payload.get("email"), role=payload.get("role"))
