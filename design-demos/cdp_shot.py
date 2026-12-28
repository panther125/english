"""Minimal Chrome DevTools Protocol helper for capturing real app states."""
import base64
import json
import os
import socket
import struct
import subprocess
import sys
import time
import urllib.request

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


class CDP:
    def __init__(self, url: str, width=1440, height=960, port=9333, profile=None):
        self.port = port
        self.profile = profile or os.path.join(os.path.dirname(__file__), f".cdp-profile-{port}")
        self.proc = subprocess.Popen(
            [
                CHROME,
                "--headless=new",
                "--disable-gpu",
                "--no-sandbox",
                "--hide-scrollbars",
                f"--remote-debugging-port={port}",
                f"--user-data-dir={self.profile}",
                f"--window-size={width},{height}",
                url,
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        ws_url = None
        for _ in range(60):
            try:
                data = json.load(urllib.request.urlopen(f"http://127.0.0.1:{port}/json", timeout=1))
                pages = [t for t in data if t.get("type") == "page"]
                if pages:
                    ws_url = pages[0]["webSocketDebuggerUrl"]
                    break
            except Exception:
                time.sleep(0.15)
        if not ws_url:
            self.proc.terminate()
            raise RuntimeError("CDP not ready")
        host_port, path = ws_url.replace("ws://", "").split("/", 1)
        host, p = host_port.split(":")
        self.sock = socket.create_connection((host, int(p)), timeout=15)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET /{path} HTTP/1.1\r\nHost: {host_port}\r\nUpgrade: websocket\r\n"
            f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.sock.recv(4096)
        self.buf = buf.split(b"\r\n\r\n", 1)[1]
        self.mid = 0

    def _send_frame(self, payload: bytes):
        mask = os.urandom(4)
        n = len(payload)
        header = bytearray([0x81])
        if n < 126:
            header.append(0x80 | n)
        elif n < 65536:
            header.append(0x80 | 126)
            header += struct.pack("!H", n)
        else:
            header.append(0x80 | 127)
            header += struct.pack("!Q", n)
        header += mask
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        self.sock.sendall(bytes(header) + masked)

    def _read_exact(self, n):
        while len(self.buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise RuntimeError("socket closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def _recv_frame(self):
        b1, b2 = self._read_exact(2)
        n = b2 & 0x7F
        if n == 126:
            n = struct.unpack("!H", self._read_exact(2))[0]
        elif n == 127:
            n = struct.unpack("!Q", self._read_exact(8))[0]
        if b2 & 0x80:
            mask = self._read_exact(4)
            data = bytes(b ^ mask[i % 4] for i, b in enumerate(self._read_exact(n)))
        else:
            data = self._read_exact(n)
        return data.decode("utf-8", "replace")

    def call(self, method: str, params=None):
        self.mid += 1
        mid = self.mid
        self._send_frame(json.dumps({"id": mid, "method": method, "params": params or {}}).encode())
        while True:
            msg = json.loads(self._recv_frame())
            if msg.get("id") == mid:
                return msg.get("result", {})

    def eval(self, expression: str):
        return self.call(
            "Runtime.evaluate",
            {"expression": expression, "returnByValue": True, "awaitPromise": True},
        )

    def shot(self, path: str):
        res = self.call("Page.captureScreenshot", {"format": "png", "captureBeyondViewport": False})
        with open(path, "wb") as f:
            f.write(base64.b64decode(res["data"]))

    def close(self):
        try:
            self.sock.close()
        finally:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=3)
            except Exception:
                self.proc.kill()


if __name__ == "__main__":
    url = sys.argv[1]
    out_dir = sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    c = CDP(url)
    try:
        c.call("Page.enable")
        time.sleep(1.8)
        c.shot(os.path.join(out_dir, "01-home.png"))
        c.eval("Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='我的课程包')?.click()")
        time.sleep(0.9)
        c.shot(os.path.join(out_dir, "02-courses.png"))
        c.eval("document.querySelector('.jlb-course-pack')?.click()")
        time.sleep(1.2)
        c.shot(os.path.join(out_dir, "03-detail.png"))
        # click primary start button in detail
        c.eval("Array.from(document.querySelectorAll('button')).find(b=>/开始练习|开始学习|开始挑战/.test(b.textContent))?.click()")
        time.sleep(1.4)
        c.shot(os.path.join(out_dir, "04-stage.png"))
        print("captured:", sorted(os.listdir(out_dir)))
    finally:
        c.close()
