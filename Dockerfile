FROM python:3.13-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd -r asti && mkdir /data && chown asti /data /srv
ENV DATA_DIR=/data HOST=0.0.0.0 PYTHONUNBUFFERED=1
VOLUME /data
USER asti
EXPOSE 3000
CMD ["sh", "-c", "python manage.py tayyorla && exec python run.py"]
