#!/usr/bin/env python3
"""OmniFreq local SDR bridge. Real hardware only; no synthetic signal path."""
from __future__ import annotations
import json, os, sys, threading, traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

HOST = "127.0.0.1"
PORT = int(os.environ.get("OMNIFREQ_PORT", "8765"))
ALLOWED_ORIGINS = {
    "https://omnifreq-kung-fu-drew.vercel.app",
    "https://omnifreq-git-main-kung-fu-drew.vercel.app",
    "https://omnifreq-dna00q5ez-kung-fu-drew.vercel.app",
    "http://127.0.0.1:4173",
    "http://localhost:4173",
}
RX = None
LOCK = threading.RLock()
DEVICE = None
STREAM = None
RUNNING = False
CONFIG = {"frequency": 100_100_000.0, "sample_rate": 2_400_000.0, "bandwidth": 0.0, "gain": None, "channel": 0}
LAST_ERROR = None
SAMPLES_READ = 0

try:
    import numpy as np
except Exception:
    np = None
try:
    import SoapySDR
    from SoapySDR import SOAPY_SDR_RX, SOAPY_SDR_CF32
except Exception as exc:
    SoapySDR = None
    SOAPY_IMPORT_ERROR = str(exc)
else:
    SOAPY_IMPORT_ERROR = None


def json_safe(value):
    if isinstance(value, dict):
        return {str(k): json_safe(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [json_safe(v) for v in value]
    if isinstance(value, (str, int, float, bool)) or value is None:
        return value
    return str(value)


def enumerate_devices():
    if SoapySDR is None:
        return [], "SoapySDR Python bindings unavailable: " + (SOAPY_IMPORT_ERROR or "unknown import error")
    try:
        found = SoapySDR.Device.enumerate()
        return [json_safe(dict(item)) for item in found], None
    except Exception as exc:
        return [], f"Device enumeration failed: {exc}"


def device_capabilities(dev):
    ch = CONFIG["channel"]
    caps = {"driver": dev.getDriverKey(), "hardware": dev.getHardwareKey(), "channels": []}
    try:
        info = dev.getHardwareInfo()
        caps["hardware_info"] = json_safe(dict(info))
    except Exception:
        caps["hardware_info"] = {}
    for channel in range(max(1, int(dev.getNumChannels(SOAPY_SDR_RX)))):
        item = {"channel": channel}
        for key, fn in (
            ("frequency_ranges_hz", lambda: dev.getFrequencyRange(SOAPY_SDR_RX, channel)),
            ("sample_rate_ranges_sps", lambda: dev.getSampleRateRange(SOAPY_SDR_RX, channel)),
            ("bandwidth_ranges_hz", lambda: dev.getBandwidthRange(SOAPY_SDR_RX, channel)),
            ("gain_names", lambda: dev.listGains(SOAPY_SDR_RX, channel)),
            ("antennas", lambda: dev.listAntennas(SOAPY_SDR_RX, channel)),
        ):
            try: item[key] = json_safe(fn())
            except Exception as exc: item[key + "_error"] = str(exc)
        try: item["gain"] = float(dev.getGain(SOAPY_SDR_RX, channel))
        except Exception: pass
        caps["channels"].append(item)
    return caps


def stop_stream():
    global STREAM, RUNNING
    if DEVICE is not None and STREAM is not None:
        try:
            if RUNNING:
                DEVICE.deactivateStream(STREAM)
        finally:
            DEVICE.closeStream(STREAM)
    STREAM = None
    RUNNING = False


def close_device():
    global DEVICE
    stop_stream()
    if DEVICE is not None:
        DEVICE = None


class Handler(BaseHTTPRequestHandler):
    server_version = "OmniFreqBridge/0.1"

    def log_message(self, fmt, *args):
        print("[bridge] " + (fmt % args), flush=True)

    def _headers(self, status=200, content_type="application/json"):
        origin = self.headers.get("Origin", "")
        self.send_response(status)
        allowed = origin in ALLOWED_ORIGINS or (origin.startswith("https://omnifreq-") and origin.endswith("-kung-fu-drew.vercel.app"))
        if allowed:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()

    def _json(self, data, status=200):
        body = json.dumps(data, separators=(",", ":")).encode()
        self._headers(status)
        self.wfile.write(body)

    def _body(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length > 16384:
            raise ValueError("Request body too large")
        return json.loads(self.rfile.read(length) or b"{}")

    def do_OPTIONS(self):
        self._headers(204)

    def do_GET(self):
        global SAMPLES_READ
        path = urlparse(self.path).path
        if path == "/api/status":
            devices, error = enumerate_devices()
            with LOCK:
                self._json({"service": "OmniFreq SDR Bridge", "version": "0.1.0",
                    "backend": "SoapySDR" if SoapySDR else None,
                    "soapy_available": SoapySDR is not None, "import_error": SOAPY_IMPORT_ERROR,
                    "device_count": len(devices), "devices": devices, "device_open": DEVICE is not None,
                    "streaming": RUNNING, "config": CONFIG, "samples_read": SAMPLES_READ,
                    "last_error": LAST_ERROR or error})
            return
        if path == "/api/devices":
            devices, error = enumerate_devices()
            self._json({"devices": devices, "error": error})
            return
        if path == "/api/iq":
            if np is None:
                self._json({"error": "NumPy is required for IQ transport."}, 503); return
            if DEVICE is None or STREAM is None or not RUNNING:
                self._json({"error": "No active hardware stream. Open a device and start the receiver first."}, 409); return
            count = max(256, min(65536, int(parse_qs(urlparse(self.path).query).get("count", ["8192"])[0])))
            with LOCK:
                buffer = np.empty(count, dtype=np.complex64)
                result = DEVICE.readStream(STREAM, [buffer], count, 0, 0, 250000)
                ret = int(result.ret)
                if ret <= 0:
                    self._json({"error": f"SoapySDR readStream returned {ret}", "stream_code": ret}, 503); return
                SAMPLES_READ += ret
                payload = buffer[:ret].astype("<c8", copy=False).tobytes()
            self._headers(200, "application/octet-stream")
            self.wfile.write(payload)
            return
        self._json({"error": "Not found"}, 404)

    def do_POST(self):
        global DEVICE, STREAM, RUNNING, LAST_ERROR, CONFIG
        path = urlparse(self.path).path
        try:
            data = self._body()
            with LOCK:
                if path == "/api/open":
                    if SoapySDR is None:
                        raise RuntimeError("SoapySDR is not installed. Install the native SDR runtime and device driver first.")
                    close_device()
                    args = data.get("args")
                    if not isinstance(args, dict) or not args:
                        raise ValueError("Select a discovered SDR device before opening it.")
                    DEVICE = SoapySDR.Device({str(k): str(v) for k, v in args.items()})
                    caps = device_capabilities(DEVICE)
                    self._json({"ok": True, "capabilities": caps, "device": json_safe(args)})
                    return
                if path == "/api/config":
                    if DEVICE is None: raise RuntimeError("Open an SDR device first.")
                    ch = int(data.get("channel", CONFIG["channel"]))
                    freq = float(data.get("frequency", CONFIG["frequency"]))
                    rate = float(data.get("sample_rate", CONFIG["sample_rate"]))
                    bw = float(data.get("bandwidth", CONFIG["bandwidth"]))
                    gain = data.get("gain", CONFIG["gain"])
                    if not (1_000 <= freq <= 10_000_000_000): raise ValueError("Frequency outside safety bounds.")
                    if not (1_000 <= rate <= 100_000_000): raise ValueError("Sample rate outside safety bounds.")
                    if STREAM is not None: stop_stream()
                    DEVICE.setSampleRate(SOAPY_SDR_RX, ch, rate)
                    DEVICE.setFrequency(SOAPY_SDR_RX, ch, freq)
                    if bw and bw > 0: DEVICE.setBandwidth(SOAPY_SDR_RX, ch, bw)
                    if gain is not None: DEVICE.setGain(SOAPY_SDR_RX, ch, float(gain))
                    CONFIG = {"frequency": freq, "sample_rate": rate, "bandwidth": bw, "gain": gain, "channel": ch}
                    self._json({"ok": True, "config": CONFIG})
                    return
                if path == "/api/start":
                    if DEVICE is None: raise RuntimeError("Open an SDR device first.")
                    if STREAM is None:
                        STREAM = DEVICE.setupStream(SOAPY_SDR_RX, SOAPY_SDR_CF32, [CONFIG["channel"]])
                    code = DEVICE.activateStream(STREAM)
                    if code != 0: raise RuntimeError(f"activateStream failed with code {code}")
                    RUNNING = True
                    self._json({"ok": True, "streaming": True})
                    return
                if path == "/api/stop":
                    stop_stream(); self._json({"ok": True, "streaming": False}); return
                if path == "/api/close":
                    close_device(); self._json({"ok": True, "device_open": False}); return
                self._json({"error": "Not found"}, 404)
        except Exception as exc:
            LAST_ERROR = str(exc)
            self._json({"error": str(exc), "type": type(exc).__name__}, 400)


def main():
    if np is None:
        print("ERROR: NumPy is missing. Install it in the SDR environment.", file=sys.stderr)
        raise SystemExit(2)
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.daemon_threads = True
    print(f"OmniFreq SDR Bridge listening on http://{HOST}:{PORT}", flush=True)
    print("Loopback only. Close this window to stop the local hardware service.", flush=True)
    if SoapySDR is None:
        print("SoapySDR unavailable: " + (SOAPY_IMPORT_ERROR or "unknown"), flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
