from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests
import logging

app = FastAPI()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Message(BaseModel):
    text: str

OLLAMA_URL = "http://localhost:11434/api/generate"  # Standard localhost

@app.post("/api/chat")
async def chat_with_llama(message: Message):
    try:
        logger.info(f"Received message: {message.text}")
        
        prompt = {
            "model": "llama3",
            "prompt": message.text,
            "stream": False
        }
        
        logger.info(f"Sending to Ollama: {prompt}")
        response = requests.post(OLLAMA_URL, json=prompt, timeout=30)
        response.raise_for_status()
        
        result = response.json()
        logger.info(f"Received from Ollama: {result}")
        
        return {"response": result.get("response", "No response generated")}
        
    except requests.exceptions.RequestException as e:
        logger.error(f"Ollama connection error: {str(e)}")
        raise HTTPException(
            status_code=502,
            detail=f"Could not connect to Ollama service: {str(e)}"
        )
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"An unexpected error occurred: {str(e)}"
        )@app.post("/api/chat")
async def chat_with_llama(message: Message):
    try:
        logger.info(f"Received message: {message.text}")
        
        prompt = {
            "model": "llama3",
            "prompt": message.text,
            "stream": False,
            "options": {
                "temperature": 0.7,
                "num_ctx": 2048
            }
        }
        
        logger.info(f"Sending to Ollama: {prompt}")
        response = requests.post(
            "http://localhost:11434/api/generate",
            json=prompt,
            timeout=60
        )
        
        # Add detailed response logging
        logger.info(f"Ollama response status: {response.status_code}")
        logger.info(f"Ollama response content: {response.text}")
        
        response.raise_for_status()
        result = response.json()
        
        if not result.get("response"):
            logger.warning("Ollama returned empty response")
            return {"response": "I didn't get a response. Please try again."}
            
        return {"response": result["response"]}
        
    except requests.exceptions.HTTPError as e:
        error_detail = f"Ollama API error: {str(e)} - Response: {e.response.text if e.response else 'None'}"
        logger.error(error_detail)
        raise HTTPException(
            status_code=502,
            detail=error_detail
        )
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"An unexpected error occurred: {str(e)}"
        )