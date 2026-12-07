
from getpass import getpass

from app.database import get_db
from app.models import User
from app.security import hash_password

EMAIL = "sudhanvastays73@gmail.com"

db = next(get_db())

try:
    user = db.query(User).filter(User.email == EMAIL).first()

    if not user:
        print("Admin account not found.")
    elif str(user.role).lower().split(".")[-1] != "admin":
        print("Safety check failed: account is not an admin.")
    elif not user.is_active:
        print("Account is inactive. No changes made.")
    else:
        password = getpass("Enter your NEW admin password: ")
        confirm = getpass("Confirm your NEW admin password: ")

        if len(password) < 8:
            print("Password must contain at least 8 characters.")
        elif password != confirm:
            print("Passwords do not match.")
        else:
            user.password_hash = hash_password(password)
            db.commit()
            print("SUCCESS: Admin password updated!")
            print("Your admin email and role remain unchanged.")

except Exception as error:
    db.rollback()
    print("Reset failed:", error)

finally:
    db.close()
