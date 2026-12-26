"""Ishga tushirish: python run.py"""
import uvicorn

from app import config

if __name__ == "__main__":
    print(f"O'yin: http://localhost:{config.PORT}   Admin: http://localhost:{config.PORT}/admin", flush=True)
    # workers=1 shart: jamoalar holati xotirada turadi
    uvicorn.run("app.main:app", host=config.HOST, port=config.PORT, workers=1, ws_max_size=2048,
                proxy_headers=False, access_log=False)
