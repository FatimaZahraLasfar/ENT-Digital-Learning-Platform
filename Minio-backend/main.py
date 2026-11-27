from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi import Header
import boto3
from io import BytesIO
from cassandra.cluster import Cluster
from cassandra.auth import PlainTextAuthProvider
from datetime import datetime
import uuid
import os
from cassandra.query import PreparedStatement

app = FastAPI()

# CORS config
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MinIO config
MINIO_ENDPOINT = "localhost:9000"
MINIO_ACCESS_KEY = "minioadmin"
MINIO_SECRET_KEY = "minioadmin"
MINIO_BUCKET = "cours-files"

# Cassandra config
CASSANDRA_HOSTS = os.getenv("CASSANDRA_HOSTS", "localhost").split(",")
CASSANDRA_KEYSPACE = os.getenv("CASSANDRA_KEYSPACE", "my_keyspace")

# Initialize Cassandra
auth_provider = PlainTextAuthProvider(
    username=os.getenv("CASSANDRA_USER", "cassandra"), 
    password=os.getenv("CASSANDRA_PASS", "cassandra")
)
cluster = Cluster(CASSANDRA_HOSTS, auth_provider=auth_provider)
session = cluster.connect(CASSANDRA_KEYSPACE)

# Initialize MinIO client
s3 = boto3.client(
    "s3",
    endpoint_url=f"http://{MINIO_ENDPOINT}",
    aws_access_key_id=MINIO_ACCESS_KEY,
    aws_secret_access_key=MINIO_SECRET_KEY,
)

# Ensure bucket exists
try:
    s3.head_bucket(Bucket=MINIO_BUCKET)
except:
    s3.create_bucket(Bucket=MINIO_BUCKET)

@app.post("/api/upload")
async def upload_file(
    file: UploadFile = File(...), 
    title: str = Form(...), 
    author: str = Form(...),
    module_id: str = Form(...),
    authorization: str = Header(None)
):
    try:
        # Validate authorization header
        if not authorization:
            raise HTTPException(status_code=401, detail="Authorization required")
        
        try:
            role, user_email = authorization.split(":")
            module_uuid = uuid.UUID(module_id)  # Convert to UUID here
        except ValueError as e:
            raise HTTPException(status_code=400, detail=f"Invalid UUID format: {str(e)}")

        # Validate file type
        file_extension = file.filename.split('.')[-1].lower()
        if file_extension not in ['pdf', 'docx', 'pptx']:
            raise HTTPException(
                status_code=400, 
                detail="Unsupported file type. Only PDF, DOCX, PPTX allowed"
            )
        
        # Get user from database by email
        user = session.execute(
        "SELECT user_id FROM users WHERE email = %s ALLOW FILTERING",
        (user_email,)
        ).one()
        professor_uuid = uuid.UUID(str(user.user_id))
        
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Verify permissions for teachers
        if role == "teacher":
        # Fetch user's UUID from the database
             user = session.execute(
                "SELECT user_id FROM users WHERE email = %s",
        (user_email,)
        ).one()

    # Explicitly cast UUIDs
        professor_uuid = user.user_id  # Already UUID type from Cassandra
        module_uuid = uuid.UUID(module_id)

    # Use parameter binding without ALLOW FILTERING
        teaches_module = session.execute(
            "SELECT * FROM professor_modules WHERE professor_id = %s AND module_id = %s",
        (professor_uuid, module_uuid)
        ).one()
            
        if not teaches_module:
            raise HTTPException(status_code=403, detail="You don't teach this module")

        # Generate file ID and MinIO path
        file_id = uuid.uuid4()
        minio_filename = f"{file_id}.{file_extension}"
        
        # Upload to MinIO
        try:
            file_content = await file.read()
            s3.upload_fileobj(BytesIO(file_content), MINIO_BUCKET, minio_filename)
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to upload file to storage: {str(e)}"
            )

        # Get module info
        module = session.execute(
        "SELECT name, filiere_id FROM modules WHERE module_id = %s",
        (module_uuid,)
        ).one()
        if not module:
            raise HTTPException(status_code=400, detail="Invalid module ID")

        # Store metadata in Cassandra
        try:
            session.execute(
    """
    INSERT INTO cours_files (
        file_id, original_filename, display_title, 
        file_type, file_size, author, author_id,
        module_id, module_name, upload_date, minio_path,
        filiere_id 
    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """,
    (
        file_id, file.filename, title,
        file_extension, len(file_content), author,
        uuid.UUID(str(user.user_id)), module_uuid, module.name,
        datetime.now(), minio_filename,
        module.filiere_id 
    )
)
            print(f"Query: SELECT * FROM professor_modules WHERE professor_id={professor_uuid} AND module_id={module_uuid}")
        except Exception as e:
            # Clean up the uploaded file if DB insert fails
            s3.delete_object(Bucket=MINIO_BUCKET, Key=minio_filename)
            raise HTTPException(
                status_code=500,
                detail=f"Failed to store file metadata: {str(e)}"
            )

        return {
            "id": str(file_id),
            "title": title,
            "author": author,
            "type": file_extension,
            "size": len(file_content),
            "original_filename": file.filename,
            "module_id": module_id,
            "module_name": module.name
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
    

@app.get("/api/files")
def list_files(authorization: str = Header(None)):
    try:
        if not authorization:
            raise HTTPException(status_code=401, detail="Authorization required")
        
        try:
            role, user_email = authorization.split(":")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid authorization format")

        user = session.execute(
            "SELECT * FROM users WHERE email = %s ALLOW FILTERING",
            (user_email,)
        ).one()
        
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        rows = []
        if role == "student":
            if user.current_filiere_id:
                rows = session.execute(
                "SELECT * FROM cours_files WHERE filiere_id = %s",
                    (user.current_filiere_id,)
                )
            else:
                rows = []
        elif role == "teacher":
            module_rows = session.execute(
                "SELECT module_id FROM professor_modules WHERE professor_id = %s",
                (user.user_id,)
            )
            module_ids = [row.module_id for row in module_rows]
            
            if not module_ids:
                return []

            # Build dynamic IN clause with UUID parameters
            in_clause = ", ".join(["%s"] * len(module_ids))
            query = f"""
                SELECT * FROM cours_files 
                WHERE module_id IN ({in_clause})
                ALLOW FILTERING
            """
            
            # Execute with UUID parameters
            rows = session.execute(query, module_ids)
        else:  # admin
            rows = session.execute("SELECT * FROM cours_files")

        files = []
        for row in rows:
            try:
                # Get file size with MinIO fallback
                size = row.file_size
                try:
                    head = s3.head_object(Bucket=MINIO_BUCKET, Key=row.minio_path)
                    size = head["ContentLength"]
                except: pass

                # Get module name safely
                module_name = "Unknown Module"
                if row.module_id:
                    module = session.execute(
                        "SELECT name, filiere_id FROM modules WHERE module_id = %s",
                        (row.module_id,)
                    ).one()
                    module_name = module.name if module else module_name

                files.append({
                    "id": str(row.file_id),
                    "title": row.display_title,
                    "type": row.file_type,
                    "size": size,
                    "author": row.author,
                    "original_filename": row.original_filename,
                    "module_id": str(row.module_id),
                    "module_name": module_name
                })
                
            except Exception as e:
                print(f"Skipping invalid entry: {str(e)}")
                continue

        return files
        
    except Exception as e:
        raise HTTPException(
            status_code=500, 
            detail=f"Failed to fetch files: {str(e)}"
        )

@app.get("/api/download/{file_id}")
def download_file(file_id: str, authorization: str = Header(None)):
    try:
        print(f"Attempting download for file_id: {file_id}")

        # Validate UUID
        try:
            file_uuid = uuid.UUID(file_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid file ID format")

        # Fetch metadata
        row = session.execute(
            "SELECT minio_path, original_filename FROM cours_files WHERE file_id = %s ALLOW FILTERING",
            (file_uuid,)
        ).one()

        if not row:
            raise HTTPException(status_code=404, detail="File not found in database")

        # Verify MinIO file exists
        try:
            s3.head_object(Bucket=MINIO_BUCKET, Key=row.minio_path)
        except Exception as e:
            raise HTTPException(
                status_code=404,
                detail=f"File not found in storage: {row.minio_path}. Error: {str(e)}"
            )

        # Stream the file
        file_obj = BytesIO()
        s3.download_fileobj(MINIO_BUCKET, row.minio_path, file_obj)
        file_obj.seek(0)

        return StreamingResponse(
            file_obj,
            media_type="application/octet-stream",
            headers={
                "Content-Disposition": f'attachment; filename="{row.original_filename}"',
                "Access-Control-Expose-Headers": "Content-Disposition"
            }
        )

    except HTTPException as he:
        raise he
    except Exception as e:
        print(f"DOWNLOAD ERROR: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")
    
@app.put("/api/files/{file_id}")
async def update_file(
    file_id: str,
    title: str = Form(None),
    authorization: str = Header(None)
):
    # Authorization checks
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization required")
    
    try:
        role, user_email = authorization.split(":")
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid authorization format")

    try:
        # Validate UUID format
        file_uuid = uuid.UUID(file_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid file ID format")

    try:
        # Fetch partition keys (filiere_id, module_id)
        metadata_row = session.execute(
            "SELECT filiere_id, module_id FROM cours_files WHERE file_id = %s ALLOW FILTERING",
            (file_uuid,)
        ).one()

        if not metadata_row:
            raise HTTPException(status_code=404, detail="File not found")

        # Update with full primary key
        session.execute(
            """
            UPDATE cours_files 
            SET display_title = %s 
            WHERE filiere_id = %s 
              AND module_id = %s 
              AND file_id = %s
            """,
            (
                title,
                metadata_row.filiere_id,
                metadata_row.module_id,
                file_uuid
            )
        )

        return {"message": "File title updated successfully"}
    except Exception as e:
        print(f"UPDATE ERROR: {str(e)}")  # Log the error
        raise HTTPException(status_code=500, detail=str(e))
    

@app.delete("/api/files/{file_id}")
async def delete_file(file_id: str, authorization: str = Header(None)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization required")
    
    try:
        role, user_email = authorization.split(":")
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid authorization format")

    try:
        # Get user UUID
        user = session.execute(
            "SELECT user_id FROM users WHERE email = %s",
            (user_email,)
        ).one()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        user_uuid = user.user_id

        # Get file metadata
        file_uuid = uuid.UUID(file_id)
        row = session.execute(
    "SELECT filiere_id, module_id, minio_path, author_id FROM cours_files WHERE file_id = %s ALLOW FILTERING",
    (file_uuid,)
).one()
        
        if not row:
            raise HTTPException(status_code=404, detail="File not found")
        
        # Verify ownership
        if role == "teacher" and row.author_id != user_uuid:
            raise HTTPException(status_code=403, detail="You can only delete your own files")

        # Delete from storage
        s3.delete_object(Bucket=MINIO_BUCKET, Key=row.minio_path)
        
        # Delete from database
        session.execute(
    "DELETE FROM cours_files WHERE filiere_id = %s AND module_id = %s AND file_id = %s",
    (row.filiere_id, row.module_id, file_uuid)
)
        
        return {"message": "File deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@app.get("/api/teacher-modules")
def get_teacher_modules(authorization: str = Header(None)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization required")
    
    try:
        role, email = authorization.split(":")
        
        # 1. Find user by email
        user = session.execute(
            "SELECT user_id FROM users WHERE email = %s ALLOW FILTERING",
            (email,)
        ).one()
        
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
            
        user_id = user.user_id
        
        if role == "admin":
            # Admins get all modules
            modules = session.execute("SELECT module_id, name FROM modules")
        elif role == "teacher":
            # 2. Get module IDs for this teacher
            module_rows = session.execute(
                "SELECT module_id FROM professor_modules WHERE professor_id = %s",
                (user_id,)
            )
            
            if not module_rows:
                return []
            
            #  Get module details using individual queries
            modules = []
            for row in module_rows:
                module = session.execute(
                    "SELECT module_id, name FROM modules WHERE module_id = %s",
                    (row.module_id,)
                ).one()
                if module:
                    modules.append(module)
        else:
            raise HTTPException(status_code=403, detail="Unauthorized role")
        
        return [{"id": str(row.module_id), "name": row.name} for row in modules]
        
    except Exception as e:
        print(f"Error fetching modules: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch modules: {str(e)}"
        )
    
@app.put("/api/files/{file_id}/content")
async def update_file_content(
    file_id: str,
    file: UploadFile = File(...),
    authorization: str = Header(None)
):
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization required")
    
    try:
        role, user_email = authorization.split(":")
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid authorization format")

    try:
        # Get user's UUID
        user = session.execute(
            "SELECT user_id FROM users WHERE email = %s",
            (user_email,)
        ).one()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        user_uuid = user.user_id

        # Verify file exists and ownership
        file_uuid = uuid.UUID(file_id)
        metadata_row = session.execute(
            "SELECT filiere_id, module_id, author_id, minio_path FROM cours_files WHERE file_id = %s ALLOW FILTERING",
            (file_uuid,)
        ).one()
        
        if not metadata_row:
            raise HTTPException(status_code=404, detail="File not found")
        if role == "teacher" and metadata_row.author_id != user_uuid:
            raise HTTPException(status_code=403, detail="You can only update your own files")

        # Validate file type
        file_extension = file.filename.split('.')[-1].lower()
        if file_extension not in ['pdf', 'docx', 'pptx']:
            raise HTTPException(status_code=400, detail="Unsupported file type")

        # Update MinIO
        new_filename = f"{file_uuid}.{file_extension}"
        file_content = await file.read()
        s3.upload_fileobj(BytesIO(file_content), MINIO_BUCKET, new_filename)

        # Update database
        session.execute(
            """
            UPDATE cours_files SET 
                file_type = %s,
                file_size = %s,
                original_filename = %s,
                minio_path = %s
            WHERE filiere_id = %s AND module_id = %s AND file_id = %s
            """,
            (
                file_extension,
                len(file_content),
                file.filename,
                new_filename,
                metadata_row.filiere_id,
                metadata_row.module_id,
                file_uuid
            )
        )
        updated_file = session.execute(
            "SELECT * FROM cours_files WHERE file_id = %s ALLOW FILTERING",
            (file_uuid,)
        ).one()

        return {"id": str(updated_file.file_id),
            "title": updated_file.display_title,
            "type": updated_file.file_type,
            "size": updated_file.file_size,
            "author": updated_file.author,
            "original_filename": updated_file.original_filename,
            "module_id": str(updated_file.module_id),
            "module_name": updated_file.module_name}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))