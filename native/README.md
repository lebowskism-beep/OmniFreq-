# OmniFreq Local SDR Bridge (Windows first)

This is the first real-hardware path. It uses SoapySDR's native device drivers and streams real complex-float IQ samples to the OmniFreq UI. It contains no simulated signal generator.

## Runtime

The supported first Windows setup is [Radioconda](https://github.com/radioconda/radioconda-installer), which supplies a managed SDR software environment and Windows packages for SoapySDR and multiple hardware families.

Open the **Radioconda Prompt**, then install/verify the runtime packages:

```powershell
mamba install -c conda-forge soapysdr numpy soapysdr-module-rtlsdr
python native/check-sdr-runtime.py
SoapySDRUtil --find
```

For RTL-SDR devices on Windows, install WinUSB for the dongle's **Bulk-In, Interface (Interface 0)** using Zadig. Do not replace drivers for unrelated USB devices. Disconnect and reconnect the dongle after driver replacement.

Other hardware families need their corresponding driver module and vendor-specific firmware/driver setup. Radioconda documents the available hardware families and setup notes.

## Start the local bridge

From the repository root, in Radioconda Prompt:

```powershell
python native/omnifreq_service.py
```

The bridge binds only to 127.0.0.1:8765. It exposes device enumeration, open/configure/start/stop and binary CF32 IQ reads. The browser UI uses the local bridge; Vercel hosts only the frontend and never receives the raw device stream.

## Security and safety

- Loopback-only listener. No LAN or public binding.
- Browser origins are explicitly allow-listed.
- Private Network Access preflight is answered for supported local app origins.
- RX only. There is no transmit API or TX code path.
- The bridge does not install drivers or alter USB device drivers automatically.
- Device selection is explicit; no device is opened without user action.

## Current support boundary

The adapter is SoapySDR-based. Device detection and live streaming require the matching native SoapySDR driver module and a compatible USB/vendor driver. The service has not yet been tested against a physical device in this environment. Reported device capabilities come from the actual driver's API when connected.
