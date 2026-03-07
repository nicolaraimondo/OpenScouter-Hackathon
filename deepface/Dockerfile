FROM python:3.11-slim

# Install ALL system libs that opencv-python (full) needs
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 libxcb1 libsm6 libxext6 libxrender1 libgl1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY server.py .

EXPOSE 5050

CMD ["python", "server.py"]
