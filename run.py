import os
import sys
import subprocess

def main():
    # Set the working directory to the directory containing run.py (project root)
    project_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(project_dir)
    
    venv_dir = os.path.join(project_dir, "venv")
    
    # Path to virtual environment python
    if sys.platform == "win32":
        venv_python = os.path.join(venv_dir, "Scripts", "python.exe")
    else:
        venv_python = os.path.join(venv_dir, "bin", "python")
        
    # Check if we are running in the virtual environment
    # Normalize paths for Windows case-insensitivity
    in_venv = (os.path.abspath(sys.executable).lower() == os.path.abspath(venv_python).lower() or 
               hasattr(sys, 'real_prefix') or 
               (sys.base_prefix != sys.prefix))
    
    if not in_venv:
        # If venv doesn't exist, create it
        if not os.path.exists(venv_dir):
            print("Virtual environment not found. Creating venv...")
            subprocess.run([sys.executable, "-m", "venv", "venv"], check=True)
            print("Venv created successfully.")
            
        # Ensure pip is up to date and requirements are installed
        print("Checking/installing dependencies from requirements.txt...")
        requirements_path = os.path.join(project_dir, "requirements.txt")
        
        # Upgrade pip first
        subprocess.run([venv_python, "-m", "pip", "install", "--upgrade", "pip"], check=True)
        
        # Install requirements
        subprocess.run([venv_python, "-m", "pip", "install", "-r", requirements_path], check=True)
        
        # Clear the terminal screen to present a clean startup display
        os.system('cls' if os.name == 'nt' else 'clear')
        
        # Start the app via the venv python
        print("\n" + "="*50)
        print("  Starting MarkItDown Studio Server...")
        print("  Local URL: http://127.0.0.1:8000")
        print("="*50 + "\n")
        
        # Run uvicorn in reload mode
        cmd = [venv_python, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload"]
        try:
            subprocess.run(cmd, cwd=project_dir)
        except KeyboardInterrupt:
            print("\nStopping MarkItDown Studio...")
    else:
        # We are inside the venv, run uvicorn
        import uvicorn
        print("\n" + "="*50)
        print("  Starting MarkItDown Studio Server...")
        print("  Local URL: http://127.0.0.1:8000")
        print("="*50 + "\n")
        try:
            uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
        except KeyboardInterrupt:
            print("\nStopping MarkItDown Studio...")

if __name__ == "__main__":
    main()
