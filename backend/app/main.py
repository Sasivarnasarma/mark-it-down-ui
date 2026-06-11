import os
import shutil
import tempfile
from typing import List
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from markitdown import MarkItDown

app = FastAPI(
    title="MarkItDown Studio API",
    description="Backend API for converting various file formats to Markdown",
    version="1.0.0"
)

# Enable CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize MarkItDown converter
try:
    md = MarkItDown()
except Exception as e:
    print(f"Error initializing MarkItDown: {e}")
    md = None

class UrlConvertRequest(BaseModel):
    url: str

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "MarkItDown Studio",
        "converter_loaded": md is not None
    }

@app.post("/api/convert")
async def convert_file(file: UploadFile = File(...)):
    if md is None:
        raise HTTPException(status_code=503, detail="MarkItDown converter is not initialized.")
    
    filename = file.filename
    _, ext = os.path.splitext(filename)
    
    # Save the uploaded file to a temporary file, preserving the file extension.
    # Preserving the extension is critical so MarkItDown knows which parser to use.
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as temp_file:
            shutil.copyfileobj(file.file, temp_file)
            temp_path = temp_file.name
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create temporary file: {str(e)}")
        
    try:
        # Run MarkItDown conversion
        result = md.convert(temp_path)
        content = result.text_content
        return {
            "success": True,
            "filename": filename,
            "content": content
        }
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "detail": f"Conversion failed: {str(e)}"
            }
        )
    finally:
        # Securely clean up the temporary file
        if os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception as cleanup_err:
                print(f"Failed to remove temporary file {temp_path}: {cleanup_err}")

@app.post("/api/convert-folder")
async def convert_folder(files: List[UploadFile] = File(...)):
    if md is None:
        raise HTTPException(status_code=503, detail="MarkItDown converter is not initialized.")
    
    combined_content = []
    
    for file in files:
        # Provide a fallback if filename is empty or None
        filename = file.filename or "unknown_file"
        _, ext = os.path.splitext(filename)
        
        try:
            with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as temp_file:
                shutil.copyfileobj(file.file, temp_file)
                temp_path = temp_file.name
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to create temporary file for {filename}: {str(e)}")
            
        try:
            # Run MarkItDown conversion
            result = md.convert(temp_path)
            if result and result.text_content:
                combined_content.append(f"# File: {filename}\n\n{result.text_content}")
            else:
                combined_content.append(f"# File: {filename}\n\n*(No text content extracted)*")
        except Exception as e:
            # If one file fails, we append the error but continue processing the rest
            combined_content.append(f"# File: {filename}\n\n*(Failed to convert: {str(e)})*")
        finally:
            if os.path.exists(temp_path):
                try:
                    os.remove(temp_path)
                except:
                    pass
                    
    return {
        "success": True,
        "filename": "folder_export",
        "content": "\n\n---\n\n".join(combined_content)
    }

@app.post("/api/convert-url")
async def convert_url(request: UrlConvertRequest):
    if md is None:
        raise HTTPException(status_code=503, detail="MarkItDown converter is not initialized.")
    
    url = request.url.strip()
    if not url.startswith(("http://", "https://")):
        raise HTTPException(status_code=400, detail="Invalid URL scheme. Must be http:// or https://")
        
    try:
        # Run MarkItDown conversion on URL
        result = md.convert(url)
        content = result.text_content
        return {
            "success": True,
            "url": url,
            "content": content
        }
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "detail": f"Failed to convert URL: {str(e)}"
            }
        )

# Mount the static files folder to serve the frontend
# Ensure this is mounted AFTER API routes to avoid intercepting API requests
static_dir = os.path.join(os.path.dirname(__file__), "static")
if os.path.exists(static_dir):
    app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")
else:
    print(f"Warning: Static files directory not found at {static_dir}")
