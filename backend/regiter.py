from cassandra.cluster import Cluster
from cassandra.auth import PlainTextAuthProvider
import uuid
from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dateutil import parser

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Cassandra configuration
CASSANDRA_HOSTS = ["localhost"]
CASSANDRA_KEYSPACE = "my_keyspace"
CASSANDRA_USER = "cassandra"
CASSANDRA_PASS = "cassandra"

# Initialize Cassandra
auth_provider = PlainTextAuthProvider(username=CASSANDRA_USER, password=CASSANDRA_PASS)
cluster = Cluster(CASSANDRA_HOSTS, auth_provider=auth_provider)
session = cluster.connect(CASSANDRA_KEYSPACE)

class StudentRegistration(BaseModel):
    first_name: str
    last_name: str
    cne: str
    birth_date: str  # Expecting format "YYYY-MM-DD"

@app.post("/api/register")
async def register_student(student: StudentRegistration):
    try:
        birth_date = parser.parse(student.birth_date).date()
        # Check if user exists
        query = """
            SELECT email, password FROM users 
            WHERE cne = %s 
            AND first_name = %s
            AND last_name = %s
            AND birth_date = %s
            ALLOW FILTERING
        """
        result = session.execute(query, (
            student.cne, 
            student.first_name, 
            student.last_name, 
            birth_date
        ))
        
        existing_user = result.one()

        if existing_user:
            return {
                "status": "exists",
                "email": existing_user.email,
                "password": existing_user.password,
                "message": "User found in system"
            }
        else:
            return {
                "status": "not_found",
                "message": "Student not found in the system"
            }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))