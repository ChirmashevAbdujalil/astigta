FROM python:3.13-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY run.py ./
COPY app app
COPY static static
RUN useradd -r talaba && mkdir /data && chown talaba /data
ENV DATA_DIR=/data HOST=0.0.0.0
VOLUME /data
USER talaba
CMD ["python", "run.py"]
