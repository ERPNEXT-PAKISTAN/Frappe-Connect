#!/usr/bin/env python3
"""Create .env from .env.example with generated secrets. Never prints secret values."""
from __future__ import annotations

import re
import secrets
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXAMPLE = ROOT / ".env.example"
TARGET = ROOT / ".env"


def set_key(src: str, key: str, value: str) -> str:
    pattern = re.compile(rf"^{re.escape(key)}=.*$", re.M)
    if pattern.search(src):
        return pattern.sub(f"{key}={value}", src, count=1)
    return src + f"\n{key}={value}\n"


def main() -> None:
    if TARGET.exists():
        print(".env already exists; leaving it unchanged.")
        return
    text = EXAMPLE.read_text()
    password = secrets.token_hex(24)
    text = set_key(text, "FRAPPE_CONNECT_ENCRYPTION_KEY", secrets.token_hex(32))
    text = set_key(text, "SESSION_SECRET", secrets.token_hex(32))
    text = set_key(text, "POSTGRES_PASSWORD", password)
    text = set_key(text, "POSTGRES_USER", "frappe_connect")
    text = set_key(text, "POSTGRES_DB", "frappe_connect")
    text = set_key(
        text,
        "DATABASE_URL",
        f"postgres://frappe_connect:{password}@frappe-connect-postgres:5432/frappe_connect",
    )
    text = set_key(text, "NODE_ENV", "production")
    text = set_key(text, "APP_URL", "http://127.0.0.1:8080")
    text = set_key(text, "DEPLOYMENT_MODE", "docker")
    TARGET.write_text(text)
    TARGET.chmod(0o600)
    print("Wrote .env with generated secrets (values not printed).")


if __name__ == "__main__":
    main()
