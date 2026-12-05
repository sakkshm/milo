from sqlalchemy import text

from .db import Base, engine
from . import models  # noqa: F401


def main():
    with engine.begin() as conn:
        # serialize concurrent container starts on a fresh volume
        conn.execute(text("SELECT pg_advisory_xact_lock(731942)"))
        Base.metadata.create_all(conn)


if __name__ == "__main__":
    main()
