import base64
import io
import logging
import os
import shutil
import tempfile
from typing import List, Dict, Any
from urllib.parse import urlparse, parse_qs
import zipfile

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from markitdown import MarkItDown

from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

# Configure structured logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("markitdown-studio")

# Initialize SlowAPI Rate Limiter
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="MarkItDown Studio API",
    description="Backend API for converting various file formats to Markdown",
    version="1.0.0"
)

# Connect Limiter state and register global RateLimitExceeded handler
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Configure CORS Middleware for development/cross-domain local integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Microsoft MarkItDown Converter
try:
    md = MarkItDown()
    logger.info("MarkItDown converter initialized successfully.")
except Exception as e:
    logger.error(f"Error initializing MarkItDown core converter: {e}", exc_info=True)
    md = None


class UrlConvertRequest(BaseModel):
    """Schema representing web/youtube document URL target conversion request."""
    url: str = Field(..., description="Fully qualified URL (http/https) to target document or resource")


def _get_converter() -> MarkItDown:
    """Helper validator to ensure the core converter dependency is initialized."""
    if md is None:
        logger.error("API request failed: MarkItDown converter is uninitialized.")
        raise HTTPException(
            status_code=503, 
            detail="MarkItDown converter is not initialized on this instance."
        )
    return md


@app.get("/api/health")
@limiter.limit("60/minute")
async def health_check(request: Request) -> Dict[str, Any]:
    """Retrieve service health status and check if converter subsystem is loaded."""
    return {
        "status": "healthy",
        "service": "MarkItDown Studio",
        "converter_loaded": md is not None
    }


@app.post("/api/convert")
@limiter.limit("20/minute")
async def convert_file(request: Request, file: UploadFile = File(...)) -> Dict[str, Any]:
    """Upload a single document or media file and convert it into markdown syntax.
    
    Supported formats include: PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx),
    EPub, Zip files, CSV, HTML, JSON, XML, TXT, and supported audio/images.
    """
    converter = _get_converter()
    filename = file.filename or "uploaded_file"
    _, ext = os.path.splitext(filename)
    
    logger.info(f"Incoming file conversion request: {filename} ({file.content_type})")
    
    # Save the uploaded stream to a temporary file preserving extension.
    # The suffix extension is critical for MarkItDown to route to the correct parsing engine.
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as temp_file:
            shutil.copyfileobj(file.file, temp_file)
            temp_path = temp_file.name
    except Exception as e:
        logger.error(f"Failed to create temporary file for input: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process file stream: {str(e)}")
        
    try:
        # Run conversion synchronously via MarkItDown wrapper
        result = converter.convert(temp_path)
        content = result.text_content if result else ""
        logger.info(f"Successfully converted file: {filename}")
        return {
            "success": True,
            "filename": filename,
            "content": content
        }
    except Exception as e:
        logger.error(f"Conversion failed for file {filename}: {str(e)}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "detail": f"Conversion failed: {str(e)}"
            }
        )
    finally:
        # Securely delete the temporary file after computation completes
        if os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception as cleanup_err:
                logger.warning(f"Failed to remove temporary file {temp_path}: {cleanup_err}")


@app.post("/api/convert-folder")
@limiter.limit("10/minute")
async def convert_folder(
    request: Request, 
    files: List[UploadFile] = File(...),
    export_type: str = Form("merge")
) -> Dict[str, Any]:
    """Upload multiple documents in a single payload and combine them into a single Markdown file

    or return them individually inside a Base64-encoded ZIP archive.
    """
    converter = _get_converter()
    logger.info(f"Incoming folder conversion request. File count: {len(files)}, export_type: {export_type}")
    
    zip_contents = []
    combined_content = []
    
    for file in files:
        filename = file.filename or "unknown_file"
        _, ext = os.path.splitext(filename)
        
        try:
            with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as temp_file:
                shutil.copyfileobj(file.file, temp_file)
                temp_path = temp_file.name
        except Exception as e:
            logger.error(f"Failed to write temporary buffer for {filename}: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Failed to create temp buffer for {filename}: {str(e)}")
            
        try:
            result = converter.convert(temp_path)
            content = result.text_content if result and result.text_content else "*(No text content extracted)*"
        except Exception as e:
            logger.error(f"Sequenced file conversion failed for {filename}: {str(e)}")
            content = f"*(Failed to convert: {str(e)})*"
        finally:
            if os.path.exists(temp_path):
                try:
                    os.remove(temp_path)
                except Exception as cleanup_err:
                    logger.debug(f"Failed to clean folder temp file {temp_path}: {cleanup_err}")
                    
        if export_type == "zip":
            zip_contents.append((filename, content))
        else:
            combined_content.append(f"# File: {filename}\n\n{content}")
            
    if export_type == "zip":
        zip_buffer = io.BytesIO()
        with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
            for fname, fcontent in zip_contents:
                base_name, _ = os.path.splitext(fname)
                zip_file.writestr(f"{base_name}.md", fcontent)
        
        zip_buffer.seek(0)
        base64_zip = base64.b64encode(zip_buffer.getvalue()).decode("utf-8")
        return {
            "success": True,
            "export_type": "zip",
            "filename": "converted_documents.zip",
            "content": base64_zip
        }
        
    return {
        "success": True,
        "export_type": "merge",
        "filename": "folder_export",
        "content": "\n\n---\n\n".join(combined_content)
    }


def normalize_youtube_url(url: str) -> str:
    """Normalize various YouTube URL formats to the standard watch?v= format required by MarkItDown."""
    try:
        parsed = urlparse(url)
        hostname = parsed.hostname or ""
        
        if "youtube.com" in hostname or "youtu.be" in hostname:
            video_id = None
            
            # 1. Handle youtu.be/VIDEO_ID
            if hostname == "youtu.be" or hostname.endswith(".youtu.be"):
                path = parsed.path.strip("/")
                if len(path) == 11:
                    video_id = path
            
            # 2. Handle /shorts/ or /embed/
            elif "/shorts/" in parsed.path or "/embed/" in parsed.path:
                parts = parsed.path.strip("/").split("/")
                for part in parts:
                    if len(part) == 11:
                        video_id = part
                        break
                        
            # 3. Handle standard watch?v=
            else:
                query_params = parse_qs(parsed.query)
                if "v" in query_params and query_params["v"]:
                    video_id = query_params["v"][0]
                    
            if video_id and len(video_id) == 11:
                return f"https://www.youtube.com/watch?v={video_id}"
    except Exception as e:
        logger.warning(f"Error while attempting to parse/normalize YouTube URL: {e}")
        
    return url


@app.post("/api/convert-url")
@limiter.limit("10/minute")
async def convert_url(request: Request, body: UrlConvertRequest) -> Dict[str, Any]:
    """Retrieve and convert a remote web page, PDF link, or YouTube URL to structured Markdown.
    
    Scheme validation requires prefix http:// or https://.
    """
    converter = _get_converter()
    raw_url = body.url.strip()
    url = normalize_youtube_url(raw_url)
    
    if url != raw_url:
        logger.info(f"Normalized YouTube URL from '{raw_url}' to '{url}'")
    else:
        logger.info(f"Incoming URL conversion request for target: {url}")
        
    if not url.startswith(("http://", "https://")):
        logger.warning(f"Rejected invalid URL scheme in request: {url}")
        raise HTTPException(
            status_code=400, 
            detail="Invalid URL scheme. Target must start with http:// or https://"
        )
        
    try:
        result = converter.convert(url)
        content = result.text_content if result else ""
        logger.info(f"Successfully converted URL target: {url}")
        return {
            "success": True,
            "url": url,
            "content": content
        }
    except Exception as e:
        logger.error(f"URL conversion failed for {url}: {str(e)}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "detail": f"Failed to convert URL resource: {str(e)}"
            }
        )


# Mount the static files folder to serve the SPA frontend interface.
# Note: Mount this after all api routes to prevent intercepting API requests.
static_dir = os.path.join(os.path.dirname(__file__), "static")
if os.path.exists(static_dir):
    app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")
    logger.info(f"Static client assets mounted from directory: {static_dir}")
else:
    logger.warning(f"Static client assets directory not found at: {static_dir}")
