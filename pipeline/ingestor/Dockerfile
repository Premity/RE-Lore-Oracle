# syntax=docker/dockerfile:1
FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    wget \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
# sentence-transformers would otherwise pull the CUDA torch build from PyPI
# (~9 GB of nvidia libs). The ingestor runs on CPU, so pin the CPU wheel.
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install --upgrade pip && \
    pip install torch==2.6.0+cpu --index-url https://download.pytorch.org/whl/cpu && \
    printf 'torch==2.6.0+cpu\n' > /tmp/torch-pins.txt && \
    pip install -c /tmp/torch-pins.txt -r requirements.txt --extra-index-url https://download.pytorch.org/whl/cpu

COPY app/ ./app/

CMD ["python", "-m", "app.main"]
