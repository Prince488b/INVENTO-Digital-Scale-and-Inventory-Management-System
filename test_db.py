from sqlalchemy import create_engine, text
from config import Config

try:
    engine = create_engine(Config.SQLALCHEMY_DATABASE_URI)

    with engine.connect() as connection:
        result = connection.execute(text("SELECT DATABASE()"))
        database_name = result.scalar()

        print("Database connection successful!")
        print("Connected database:", database_name)

except Exception as error:
    print("Database connection failed!")
    print("Error:", error)
