# OmniFreq

A modular software-defined radio workstation. This initial milestone provides a browser-based virtual SDR receiver and signal laboratory. Physical SDR hardware is not claimed as supported until the native Windows service and device-specific drivers are implemented and verified.

## Current milestone

- Virtual RF environment with configurable synthetic carriers and noise.
- Live FFT spectrum and waterfall display.
- Tuning, sample-rate, gain, bandwidth and demodulation controls.
- Browser AudioContext audio demonstration.
- Frequency bookmarks, scan sweep, signal occupancy estimate and synthetic IQ export.
- Responsive workstation UI with explicit simulated-hardware status.

## Run

No third-party runtime dependencies are required. From this directory run `python -m http.server 4173`, then open `http://localhost:4173`.

## Verification

Run `node --check src/app.js`, `node tests/smoke.cjs`, and `node tests/serve-smoke.cjs`.

See `docs/INTEGRATION_MATRIX.md` for implementation status and `docs/RECOVERY.md` for restore instructions.