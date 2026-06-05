# Use a stable, lightweight Python image
FROM python:3.11-slim

# Set environment variables to optimize Python running inside Docker
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# Install system dependencies needed for converting different media formats
# (e.g., ffmpeg for media files, build-essential for library compilations, etc.)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    ffmpeg \
    libmagic-dev \
    && rm -rf /var/lib/apt/lists/*

# Set working directory for requirements installation
WORKDIR /app

# Copy requirements file first to take advantage of Docker cache layering
COPY backend/requirements.txt /app/requirements.txt

# Upgrade pip and install all Python dependencies
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r /app/requirements.txt

# Copy the rest of the backend files into the container
COPY backend/ /app/backend/

# Set working directory to the backend folder
WORKDIR /app/backend

# Expose port 8000 for the FastAPI application
EXPOSE 8000

# Start Uvicorn ASGI server bound to all interfaces
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
