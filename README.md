# OmniFreq

A modular software-defined radio workstation. The active application is hardware-first: it discovers physical SDRs through local SoapySDR drivers and plots actual complex-float IQ samples from a local companion service. It does not substitute generated RF for a missing device.

## Current hardware milestone

- Local Windows-first SDR bridge, bound to loopback only.
- SoapySDR device enumeration and explicit device open.
- Actual driver capability probing.
- RX configuration: center frequency, sample rate, bandwidth, gain and channel.
- Real CF32 IQ streaming to the browser and live FFT spectrum/waterfall.
- Receive-only API. No transmit path.
- Honest offline states when the bridge, driver or device is missing.

## Windows setup

1. Install [Radioconda](https://github.com/radioconda/radioconda-installer) using its Windows x64 installer.
2. Open **Radioconda Prompt** and install/verify the SDR packages:

```powershell
mamba install -c conda-forge soapysdr numpy soapysdr-module-rtlsdr
python native/check-sdr-runtime.py
SoapySDRUtil --find
```

3. For RTL-SDR hardware, use Zadig to install WinUSB for the dongle's **Bulk-In, Interface (Interface 0)**. Do not replace drivers for unrelated USB devices.
4. From the repository root, in Radioconda Prompt, start the local service:

```powershell
python native/omnifreq_service.py
```

5. Open the OmniFreq web app, select **Hardware**, detect the device, open it, then start the receiver.

If SoapySDR's Python bindings are unavailable in your environment, the runtime checker will report that explicitly. Do not treat a command-line device listing alone as proof the browser stream is working.

## Network receivers

OmniFreq includes a policy-aware public KiwiSDR directory browser using the AetherSDR HTTPS mirror. It excludes offline, flagged, external-API-disabled and external-API-unknown receivers. A first direct KiwiSDR/Web-888 audio adapter attempts secure WSS connections, supports tuning and browser audio playback, and reports transport or receiver denial clearly. It does not proxy HTTP-only stations or claim raw IQ from demodulated audio. See [network receiver architecture](docs/NETWORK_RECEIVERS.md).

## Android build

OmniFreq now has an independent GitHub Actions build path. The workflow runs the existing application tests, prepares the web assets and builds a debug Android APK without using Vercel. See [Android build instructions](docs/ANDROID_BUILD.md).

The first APK wraps the current web interface. It does not yet provide native Android USB SDR drivers; the existing SoapySDR bridge remains Windows-only. That limitation is explicit rather than hidden behind a fake hardware state.

## Architecture

- Vercel is an optional hosting target, not part of the build or test pipeline.
- GitHub is the source of truth for application code and independent CI.
- The local Windows bridge owns USB access, device drivers and IQ acquisition.
- The browser receives IQ only from 127.0.0.1:8765; RF samples are not uploaded to a hosting provider.
- SoapySDR is the first hardware abstraction. Device families need their own installed driver modules.
- Browser-side CW Morse decoder for live Kiwi demodulated audio, with adjustable WPM, tone target and detection threshold.
- GNU Radio and additional decoder integrations follow as separate engine adapters.

## Verification

```sh
node --check src/live.js
node --check src/kiwi.js
node --check src/cw-core.js
node --check src/cw.js
node --check src/network.js
node tests/smoke.cjs
node tests/cw-core.cjs
node tests/serve-smoke.cjs
python -m py_compile native/omnifreq_service.py native/check-sdr-runtime.py
```

Physical hardware validation requires a supported SDR connected to the machine. No physical model is claimed verified until that end-to-end test is performed.

See [native bridge setup](native/README.md), [integration matrix](docs/INTEGRATION_MATRIX.md), [architecture](docs/ARCHITECTURE.md), [recovery](docs/RECOVERY.md) and [Android build](docs/ANDROID_BUILD.md).
