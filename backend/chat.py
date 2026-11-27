from pyexpat.errors import messages
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from fastapi.responses import StreamingResponse
import httpx
import logging
import os
from typing import List, Dict, AsyncGenerator

app = FastAPI()

# Configuration
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
MODEL_NAME = os.getenv("OLLAMA_MODEL", "tinyllama")  
TIMEOUT = float(os.getenv("TIMEOUT", "120.0"))  # Augmentation du timeout

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    messages: List[Dict[str, str]]

async def check_ollama_health():
    """Vérifie que Ollama est disponible et que le modèle est chargé"""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            # Vérification de base
            health = await client.get(f"{OLLAMA_URL}")
            health.raise_for_status()
            
            # Vérification des modèles disponibles
            models = await client.get(f"{OLLAMA_URL}/api/tags")
            models.raise_for_status()
            
            data = models.json()
            if not any(model['name'].startswith(MODEL_NAME) for model in data.get('models', [])):
                raise HTTPException(503, f"Model {MODEL_NAME} not loaded")
            
            return True
    except Exception as e:
        logger.error(f"Ollama health check failed: {str(e)}")
        raise HTTPException(503, f"Ollama unavailable: {str(e)}")

async def generate_response(prompt: str) -> AsyncGenerator[bytes, None]:
    """Génère une réponse streamée depuis Ollama"""
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            async with client.stream(
                "POST",
                f"{OLLAMA_URL}/api/generate",
                json={
                    "model": MODEL_NAME,
                    "prompt": prompt,
                    "stream": True,
                    "system": "Vous êtes un assistant utile. Répondez de manière concise et précise.",  
                    "options": {
                        "temperature": 0.7,
                        "num_ctx": 2048
                    }
                }
            ) as response:
                response.raise_for_status()
                async for chunk in response.aiter_bytes():
                    yield chunk
    except httpx.ReadTimeout:
        logger.error("Timeout lors de la génération de la réponse")
        raise HTTPException(504, "Le serveur IA a mis trop de temps à répondre")
    except Exception as e:
        logger.error(f"Erreur de génération: {str(e)}")
        raise HTTPException(500, f"Erreur de génération: {str(e)}")

@app.post("/api/chat-stream")
async def chat_stream(request: ChatRequest):
    if not request.messages or len(request.messages) == 0:
        raise HTTPException(400, "Aucun message fourni")
    """Endpoint de chat avec streaming"""
    try:
        await check_ollama_health()
        
        # Construction du prompt
        messages = request.messages
        last_message = messages[-1]
        if 'content' not in last_message:
            raise HTTPException(400, "Format de message invalide")
        prompt = f"USER: {last_message['content']}\nASSISTANT:"

        
        logger.info(f"Envoi du prompt (longueur: {len(prompt)})")
        
        return StreamingResponse(
            generate_response(prompt),
            media_type="application/x-ndjson"
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erreur inattendue: {str(e)}")
        raise HTTPException(500, "Erreur interne du serveur")

@app.get("/health")
async def health_check():
    """Endpoint de santé"""
    try:
        healthy = await check_ollama_health()
        return {
            "status": "healthy" if healthy else "unhealthy",
            "model": MODEL_NAME,
            "ollama_url": OLLAMA_URL
        }
    except HTTPException as e:
        raise
    except Exception as e:
        raise HTTPException(503, str(e))