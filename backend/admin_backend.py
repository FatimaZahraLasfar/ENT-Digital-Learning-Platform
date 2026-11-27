from fastapi import FastAPI, Depends, HTTPException, status, Security
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.middleware.cors import CORSMiddleware
from cassandra.cluster import Cluster
from cassandra.auth import PlainTextAuthProvider
from keycloak.keycloak_admin import KeycloakAdmin
from datetime import datetime
from dateutil import parser
import uuid
from pydantic import BaseModel
from typing import List, Optional, Union
import os
import secrets
import string

app = FastAPI(title="Admin Backend API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBasic()

CONFIG = {
    "KEYCLOAK": {
        "URL": "http://localhost:8080",
        "REALM": "ENT-Realm",
        "CLIENT_ID": "ent-frontend",
        "CLIENT_SECRET": "S54nFTQEJQdIKA4VbHfWYO4zG2DM4xXs"
    },
    "CASSANDRA": {
        "HOSTS": os.getenv("CASSANDRA_HOSTS", "localhost").split(","),
        "KEYSPACE": os.getenv("CASSANDRA_KEYSPACE", "my_keyspace"),
        "USER": os.getenv("CASSANDRA_USER", "cassandra"),
        "PASS": os.getenv("CASSANDRA_PASS", "cassandra")
    },
    "ADMIN_CREDENTIALS": {
        "USERNAME": os.getenv("ADMIN_USERNAME", "admin"),
        "PASSWORD": os.getenv("ADMIN_PASSWORD", "admin")
    }
}

class DepartmentCreate(BaseModel):
    name: str
    description: Optional[str] = None

class FiliereCreate(BaseModel):
    department_id: str
    name: str
    description: Optional[str] = None

class ModuleCreate(BaseModel):
    filiere_id: str
    name: str
    description: Optional[str] = None

class UserCreate(BaseModel):
    first_name: str
    last_name: str
    role: str
    cne: Optional[str] = None
    birth_date: Optional[str] = None
    departments: Optional[List[str]] = None
    filieres: Optional[List[str]] = None
    modules: Optional[List[str]] = None
    current_department_id: Optional[str] = None
    current_filiere_id: Optional[str] = None
    study_type: Optional[str] = None

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    current_department_id: Optional[Union[str, None]] = None  # Explicit None allowed
    current_filiere_id: Optional[Union[str, None]] = None
    study_type: Optional[str] = None
    departments: Optional[List[str]] = None
    filieres: Optional[List[str]] = None
    modules: Optional[List[str]] = None

class UserBase(BaseModel):
    id: str
    name: str
    email: str
    role: str
    created_at: str

class StudentResponse(UserBase):
    cne: str
    birth_date: str
    current_department: Optional[str]
    current_filiere: Optional[str]
    study_type: Optional[str]

class TeacherResponse(UserBase):
    departments: List[str]
    filieres: List[str]
    modules: List[str]  

class AdminResponse(UserBase):
    pass

class UserCreateResponse(UserBase):
    generated_password: str
    cne: Optional[str] = None
    birth_date: Optional[str] = None
    departments: Optional[List[str]] = None
    filieres: Optional[List[str]] = None
    modules: Optional[List[str]] = None
    current_department: Optional[str] = None
    current_filiere: Optional[str] = None
    study_type: Optional[str] = None

def generate_password(length=12):
    uppercase = string.ascii_uppercase
    lowercase = string.ascii_lowercase
    digits = string.digits
    special = "!@#$%^&*"
    
    password = [
        secrets.choice(uppercase),
        secrets.choice(lowercase),
        secrets.choice(digits),
        secrets.choice(special)
    ]
    
    chars = uppercase + lowercase + digits + special
    password.extend(secrets.choice(chars) for _ in range(length - 4))
    secrets.SystemRandom().shuffle(password)
    
    return ''.join(password)

def generate_email(first_name: str, last_name: str, role: str):
    first = first_name.lower().replace(" ", "")
    last = last_name.lower().replace(" ", "")
    return f"{first}_{last}@um5.ac.ma"

def get_keycloak_admin():
    try:
        return KeycloakAdmin(
            server_url=CONFIG["KEYCLOAK"]["URL"],
            realm_name=CONFIG["KEYCLOAK"]["REALM"],
            client_id=CONFIG["KEYCLOAK"]["CLIENT_ID"],
            client_secret_key=CONFIG["KEYCLOAK"]["CLIENT_SECRET"],
            verify=False,
            auto_refresh_token=['get', 'put', 'post', 'delete']
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Keycloak connection failed: {str(e)}"
        )

def get_cassandra_session():
    try:
        auth_provider = PlainTextAuthProvider(
            username=CONFIG["CASSANDRA"]["USER"],
            password=CONFIG["CASSANDRA"]["PASS"]
        )
        cluster = Cluster(CONFIG["CASSANDRA"]["HOSTS"], auth_provider=auth_provider)
        return cluster.connect(CONFIG["CASSANDRA"]["KEYSPACE"])
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Cassandra connection failed: {str(e)}"
        )

def verify_admin(credentials: HTTPBasicCredentials = Security(security)):
    if not (credentials.username == CONFIG["ADMIN_CREDENTIALS"]["USERNAME"] and
            credentials.password == CONFIG["ADMIN_CREDENTIALS"]["PASSWORD"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect admin credentials",
            headers={"WWW-Authenticate": "Basic"},
        )
    return credentials.username

@app.get("/admin/departments")
async def get_departments():
    session = get_cassandra_session()
    try:
        rows = session.execute("SELECT department_id, name FROM departments")
        return [{"id": str(row.department_id), "name": row.name} for row in rows]
    finally:
        session.cluster.shutdown()

@app.get("/admin/filieres/{department_id}")
async def get_filieres(department_id: str):
    session = get_cassandra_session()
    try:
        try:
            department_uuid = uuid.UUID(department_id)
        except ValueError:
            # If not a valid UUID, try to find by name
            dept = session.execute(
                "SELECT department_id FROM departments WHERE name = %s LIMIT 1",
                [department_id]
            ).one()
            if not dept:
                raise HTTPException(
                    status_code=404, 
                    detail=f"Department {department_id} not found"
                )
            department_uuid = dept.department_id

        rows = session.execute(
            "SELECT * FROM filieres WHERE department_id = %s",
            [department_uuid]
        )
        return [{"id": str(row.filiere_id), "name": row.name, "department_id": str(row.department_id)} for row in rows]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        session.cluster.shutdown()

@app.get("/admin/modules/{filiere_id}")
async def get_modules(filiere_id: str):
    session = get_cassandra_session()
    try:
        rows = session.execute(
            "SELECT * FROM modules WHERE filiere_id = %s",
            [uuid.UUID(filiere_id)]
        )
        return [{"id": str(row.module_id), "name": row.name,"filiere_id": str(row.filiere_id) } for row in rows]
    finally:
        session.cluster.shutdown()

@app.post("/admin/users", response_model=UserCreateResponse)
async def create_user(user: UserCreate, admin: str = Depends(verify_admin)):
    keycloak_admin = get_keycloak_admin()
    session = get_cassandra_session()
    
    try:
        if user.role == "student" and not user.cne:
            current_year = datetime.now().year % 100
            random_digits = ''.join(secrets.choice(string.digits) for _ in range(6))
            user.cne = f"{current_year:02d}{random_digits}"

        email = generate_email(user.first_name, user.last_name, user.role)
        password = generate_password()
        user_id = uuid.uuid4()
        created_at = datetime.now()

        attributes = {
            "first_name": user.first_name,
            "last_name": user.last_name
        }

        if user.role == "student":
            attributes.update({
                "cne": user.cne,
                "birth_date": user.birth_date if user.birth_date else "",
                "current_department": user.current_department_id or "",
                "current_filiere": user.current_filiere_id or "",
                "study_type": user.study_type or "normal"
            })
        elif user.role == "teacher":
            attributes.update({
                "departments": ",".join(user.departments) if user.departments else "",
                "filieres": ",".join(user.filieres) if user.filieres else "",
                "modules": ",".join(user.modules) if user.modules else ""
            })

        keycloak_user_id = keycloak_admin.create_user({
            "username": email,
            "email": email,
            "enabled": True,
            "emailVerified": True,
            "firstName": user.first_name,
            "lastName": user.last_name,
            "credentials": [{
                "type": "password",
                "value": password,
                "temporary": False
            }],
            "attributes": attributes
        })

        if not keycloak_user_id:
            raise HTTPException(status_code=400, detail="Failed to create user in Keycloak")
        
        role_name = user.role  # 'student', 'teacher', or 'admin'
        realm_roles = keycloak_admin.get_realm_roles()
        target_role = next((role for role in realm_roles if role['name'] == role_name), None)
        
        if not target_role:
            raise HTTPException(status_code=400, detail=f"Role {role_name} not found in Keycloak")
        
        keycloak_admin.assign_realm_roles(user_id=keycloak_user_id, roles=[target_role])

        session.execute(
            """
            INSERT INTO users (
        user_id, first_name, last_name, email, role,
        cne, birth_date, departments, filieres, modules,
        current_department_id, current_filiere_id, study_type,
        created_at, is_verified, password
    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """,
            (
                 user_id, 
        user.first_name, 
        user.last_name, 
        email, 
        user.role,
        user.cne if user.role == "student" else None,
        parser.parse(user.birth_date).date() if user.role == "student" and user.birth_date else None,
        [uuid.UUID(d) for d in user.departments] if user.role == "teacher" and user.departments else None,
        [uuid.UUID(f) for f in user.filieres] if user.role == "teacher" and user.filieres else None,
        [uuid.UUID(m) for m in user.modules] if user.role == "teacher" and user.modules else None,
        uuid.UUID(user.current_department_id) if user.role == "student" and user.current_department_id else None,
        uuid.UUID(user.current_filiere_id) if user.role == "student" and user.current_filiere_id else None,
        user.study_type if user.role == "student" else None,
        created_at, 
        True, 
        password
    )
        )

        response_data = {
            "id": str(user_id),
            "name": f"{user.first_name} {user.last_name}",
            "email": email,
            "role": user.role,
            "created_at": str(created_at),
            "generated_password": password
        }

        if user.role == "student":
            response_data.update({
                "cne": user.cne,
                "birth_date": user.birth_date,
                "current_department": user.current_department_id,
                "current_filiere": user.current_filiere_id,
                "study_type": user.study_type
            })
        elif user.role == "teacher":
            response_data.update({
                "departments": user.departments,
                "filieres": user.filieres,
                "modules": user.modules
            })

        return response_data

    except Exception as e:
        print(f"Error creating user: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        session.cluster.shutdown()

@app.get("/admin/users", response_model=List[Union[StudentResponse, TeacherResponse, AdminResponse]])
async def get_all_users(admin: str = Depends(verify_admin)):
    session = get_cassandra_session()
    try:
        rows = session.execute("SELECT * FROM users")
        users = []
        
        dept_rows = session.execute("SELECT department_id, name FROM departments")
        dept_map = {str(row.department_id): row.name for row in dept_rows}
        
        filiere_rows = session.execute("SELECT filiere_id, name FROM filieres")
        filiere_map = {str(row.filiere_id): row.name for row in filiere_rows}
        
        module_rows = session.execute("SELECT module_id, name FROM modules")
        module_map = {str(row.module_id): row.name for row in module_rows}
        
        for row in rows:
            user_data = {
                "id": str(row.user_id),
                "name": f"{row.first_name} {row.last_name}",
                "email": row.email,
                "role": row.role,
                "created_at": str(row.created_at)
            }
            
            if row.role == "student":
                user_data.update({
                    "cne": row.cne,
                    "birth_date": str(row.birth_date) if row.birth_date else None,
                    "current_department": dept_map.get(str(row.current_department_id)),
                    "current_filiere": filiere_map.get(str(row.current_filiere_id)),
                    "study_type": row.study_type
                })
                users.append(StudentResponse(**user_data))
            elif row.role == "teacher":
                user_data.update({
                    "departments": [dept_map.get(str(d)) for d in row.departments] if row.departments else [],
                    "filieres": [filiere_map.get(str(f)) for f in row.filieres] if row.filieres else [],
                    "modules": [module_map.get(str(m)) for m in row.modules] if row.modules else []
                })
                users.append(TeacherResponse(**user_data))
            else:
                users.append(AdminResponse(**user_data))
                
        return users
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        session.cluster.shutdown()

@app.put("/admin/users/{user_id}")
async def update_user(
    user_id: str,
    update_data: UserUpdate,
    admin: str = Depends(verify_admin)
):
    session = get_cassandra_session()
    keycloak_admin = get_keycloak_admin()
    
    try:
        # Get current user data
        user = session.execute(
            "SELECT * FROM users WHERE user_id = %s",
            [uuid.UUID(user_id)]
        ).one()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        # Get Keycloak user
        keycloak_user = keycloak_admin.get_users(query={"email": user.email})
        if not keycloak_user:
            raise HTTPException(status_code=404, detail="Keycloak user not found")
        
        # Prepare new user data
        new_first_name = update_data.first_name if update_data.first_name is not None else user.first_name
        new_last_name = update_data.last_name if update_data.last_name is not None else user.last_name
        new_email = generate_email(new_first_name, new_last_name, user.role)
        
        # Generate a new password (or keep the old one if not changing credentials)
        password = generate_password()
        
        # Delete the old Keycloak user
        try:
            keycloak_admin.delete_user(keycloak_user[0]["id"])
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Failed to delete Keycloak user: {str(e)}"
            )

        # Prepare attributes for new Keycloak user
        attributes = {
            "first_name": new_first_name,
            "last_name": new_last_name
        }

        if user.role == "student":
            current_dept = update_data.current_department_id if update_data.current_department_id is not None else user.current_department_id
            current_filiere = update_data.current_filiere_id if update_data.current_filiere_id is not None else user.current_filiere_id
            study_type = update_data.study_type if update_data.study_type is not None else user.study_type
            
            attributes.update({
                "cne": user.cne,
                "birth_date": str(user.birth_date) if user.birth_date else "",
                "current_department": str(current_dept) if current_dept else "",
                "current_filiere": str(current_filiere) if current_filiere else "",
                "study_type": study_type or "normal"
            })
        elif user.role == "teacher":
            departments = update_data.departments if update_data.departments is not None else user.departments
            filieres = update_data.filieres if update_data.filieres is not None else user.filieres
            modules = update_data.modules if update_data.modules is not None else user.modules
            
            attributes.update({
                "departments": ",".join(str(d) for d in departments) if departments else "",
                "filieres": ",".join(str(f) for f in filieres) if filieres else "",
                "modules": ",".join(str(m) for m in modules) if modules else ""
            })

        # Create new Keycloak user
        try:
            new_keycloak_user_id = keycloak_admin.create_user({
                "username": new_email,
                "email": new_email,
                "enabled": True,
                "emailVerified": True,
                "firstName": new_first_name,
                "lastName": new_last_name,
                "credentials": [{
                    "type": "password",
                    "value": password,
                    "temporary": False
                }],
                "attributes": attributes
            })
            
            if not new_keycloak_user_id:
                raise HTTPException(status_code=400, detail="Failed to create new user in Keycloak")

        # Assign realm role to the new user
            role_name = user.role  # Get current role from existing user data
            realm_roles = keycloak_admin.get_realm_roles()
            target_role = next((role for role in realm_roles if role['name'] == role_name), None)
            
            if not target_role:
                raise HTTPException(status_code=400, detail=f"Role {role_name} not found in Keycloak")
            
            keycloak_admin.assign_realm_roles(user_id=new_keycloak_user_id, roles=[target_role])
                
        except Exception as e:
            # Attempt to restore old user if creation fails
            try:
                keycloak_admin.create_user({
                    "username": user.email,
                    "email": user.email,
                    "enabled": True,
                    "emailVerified": True,
                    "firstName": user.first_name,
                    "lastName": user.last_name,
                    "credentials": [{
                        "type": "password",
                        "value": user.password,  # Assuming password is stored securely
                        "temporary": False
                    }],
                    "attributes": attributes
                })
            except Exception as restore_error:
                print(f"Failed to restore original user: {str(restore_error)}")
            
            raise HTTPException(
                status_code=400,
                detail=f"Failed to create new Keycloak user: {str(e)}"
            )

        # Update Cassandra with new data
        cassandra_updates = {
            'first_name': new_first_name,
            'last_name': new_last_name,
            'email': new_email,
            'password': password  # Store the new password
        }

        if user.role == "student":
            if update_data.current_department_id is not None:
                cassandra_updates['current_department_id'] = uuid.UUID(update_data.current_department_id) if update_data.current_department_id else None
            if update_data.current_filiere_id is not None:
                cassandra_updates['current_filiere_id'] = uuid.UUID(update_data.current_filiere_id) if update_data.current_filiere_id else None
            if update_data.study_type is not None:
                cassandra_updates['study_type'] = update_data.study_type
        elif user.role == "teacher":
            if update_data.departments is not None:
                cassandra_updates['departments'] = [uuid.UUID(d) for d in update_data.departments] if update_data.departments else None
            if update_data.filieres is not None:
                cassandra_updates['filieres'] = [uuid.UUID(f) for f in update_data.filieres] if update_data.filieres else None
            if update_data.modules is not None:
                cassandra_updates['modules'] = [uuid.UUID(m) for m in update_data.modules] if update_data.modules else None

        # Execute Cassandra update
        set_clauses = []
        values = []
        for field, value in cassandra_updates.items():
            set_clauses.append(f"{field} = %s")
            values.append(value)
        
        query = f"UPDATE users SET {', '.join(set_clauses)} WHERE user_id = %s"
        values.append(uuid.UUID(user_id))
        session.execute(query, values)

        return {
            "status": "success",
            "message": "User updated successfully",
            "new_email": new_email,
            "new_password": password  # Only returned for admin confirmation
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        session.cluster.shutdown()

@app.delete("/admin/users/{user_id}")
async def delete_user(user_id: str, admin: str = Depends(verify_admin)):
    session = get_cassandra_session()
    keycloak_admin = get_keycloak_admin()
    
    try:
        user = session.execute(
            "SELECT email FROM users WHERE user_id = %s",
            [uuid.UUID(user_id)]
        ).one()

        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        keycloak_user = keycloak_admin.get_users(query={"email": user.email})
        if keycloak_user:
            keycloak_admin.delete_user(keycloak_user[0]["id"])

        session.execute(
            "DELETE FROM users WHERE user_id = %s",
            [uuid.UUID(user_id)]
        )

        return {"status": "success", "message": "User deleted"}

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        session.cluster.shutdown()

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.get("/admin/users/{user_id}", response_model=Union[StudentResponse, TeacherResponse, AdminResponse])
async def get_user(user_id: str, admin: str = Depends(verify_admin)):
    session = get_cassandra_session()
    try:
        user = session.execute(
            "SELECT * FROM users WHERE user_id = %s",
            [uuid.UUID(user_id)]
        ).one()
        
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        # Get department/filiere mappings
        dept_rows = session.execute("SELECT department_id, name FROM departments")
        dept_map = {str(row.department_id): row.name for row in dept_rows}
        
        filiere_rows = session.execute("SELECT filiere_id, name FROM filieres")
        filiere_map = {str(row.filiere_id): row.name for row in filiere_rows}

        user_data = {
            "id": str(user.user_id),
            "name": f"{user.first_name} {user.last_name}",
            "email": user.email,
            "role": user.role,
            "created_at": str(user.created_at)
        }
        
        if user.role == "student":
            user_data.update({
                "cne": user.cne,
                "birth_date": str(user.birth_date) if user.birth_date else None,
                "current_department": dept_map.get(str(user.current_department_id)),
                "current_filiere": filiere_map.get(str(user.current_filiere_id)),
                "study_type": user.study_type
            })
            return StudentResponse(**user_data)
        elif user.role == "teacher":
            user_data.update({
                "departments": [dept_map.get(str(d)) for d in user.departments] if user.departments else [],
                "filieres": [filiere_map.get(str(f)) for f in user.filieres] if user.filieres else [],
                "modules": user.modules if user.modules else []
            })
            return TeacherResponse(**user_data)
        else:
            return AdminResponse(**user_data)

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        session.cluster.shutdown()