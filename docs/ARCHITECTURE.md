# OmniFreq Architecture

## Runtime boundaries

1. **Web UI:** receiver controls, real spectrum/waterfall, hardware status and future labs.
2. **Local native bridge:** device enumeration, driver capability probing, stream lifecycle and IQ acquisition.
3. **Hardware adapters:** SoapySDR modules first; vendor-specific SDKs can be added where required.
4. **DSP/decoder engines:** GNU Radio and dedicated decoders run as isolated local processes or adapters.
5. **Data layer:** SigMF captures, settings, bookmarks and indexed recordings.

## Local bridge

- HTTP API on 127.0.0.1:8765 only.
- Explicit CORS origin allow-list, including the OmniFreq production and preview domains.
- Private Network Access preflight response for browser-to-loopback access.
- Device enumeration is read-only until the user explicitly opens a selected device.
- IQ endpoint returns binary little-endian complex float32 samples.
- The UI performs visualization on the received sample frames.
- Raw RF data remains on the local machine.

## Hardware lifecycle

runtime_missing -> driver_missing_or_device_absent -> detected -> opened -> configured -> streaming -> stopped/disconnected/error

The application distinguishes a loaded SoapySDR runtime from a physically detected device. Driver presence is not proof that a device can be opened, and successful open is not proof of sustained streaming.

## DSP and data integrity

- The bridge performs acquisition only; it does not synthesize samples.
- IQ transport uses explicit sample format and sample count.
- The UI FFT uses a windowed complex transform and frequency-axis mapping from the actual sample rate and center frequency.
- Long-running DSP and decoder work should remain outside the browser UI thread.
- Capture format should use SigMF metadata plus raw IQ, with explicit sample format, rate, center frequency and timestamp.

## Windows direction

Radioconda is the initial supported package environment for SoapySDR and device modules on Windows. RTL-SDR requires the appropriate WinUSB driver binding. Driver installation remains user-controlled and device-specific.

## Safety

The initial bridge is receive-only. It exposes no TX, writeStream, jamming, spoofing or unauthorized transmission controls. Do not expose the local bridge to LAN or public interfaces.
