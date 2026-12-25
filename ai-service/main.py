from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from security import CurrentUser, get_current_user

app = FastAPI(title="Ôn Thi THPT AI Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/ai/whoami")
def whoami(user: CurrentUser = Depends(get_current_user)):
    """Vi du endpoint can dang nhap: dung chung token voi Spring Boot."""
    return {"id": user.id, "email": user.email, "role": user.role}
