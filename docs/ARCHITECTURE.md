# OMNIFREQ Architecture Notes

## Product boundaries

1. **Studio (web UI):** receiver controls, visualizations, virtual SDR, learning labs, recordings catalog and plugin catalog.
2. **Native service (Windows first):** device enumeration, driver and firmware diagnostics, stream lifecycle, IQ transport, native DSP and local recording access.
3. **Engine adapters:** SoapySDR, GNU Radio, dedicated vendor SDKs and decoder processes.
4. **Data layer:** SigMF metadata/data pairs, user settings, bookmarks and indexed recordings.

## Initial engineering rules

- The UI never owns time-critical DSP loops.
- Hardware capability claims are evidence-based and state-labelled.
- Device streams use bounded buffers and explicit backpressure/drop counters.
- Third-party engines run behind versioned adapter contracts; optional decoders are not bundled blindly.
- Plugin manifests declare license, version, supported OS/architectures, dependencies, permissions and entry point.
- TX is absent from the first release; future transmit paths require explicit authorization gates and hardware capability checks.

## Native service interface (planned)

Local-only authenticated IPC, initially loopback WebSocket with an ephemeral session token and strict origin validation. Control messages are JSON; IQ data is binary with explicit sample format, channel count, sample rate, center frequency, sequence number and timestamp. The service must reject arbitrary remote origins and never expose raw driver control to the public internet.

## Hardware state model

`unknown -> detected -> driver_present -> accessible -> streaming -> disconnected/error`

Each transition records device identity, driver/module version, capability report, timestamp and diagnostic details. `verified` is a separate test-evidence attribute, not a runtime state.

## Windows packaging direction

A signed desktop shell/installer will install the UI, native service and optional driver bundles independently. GNU Radio Windows provisioning will use a maintained package distribution such as Radioconda where suitable. Driver installation is opt-in and vendor-specific.

## Initial implementation

The first milestone is dependency-free browser code. It generates synthetic complex samples, computes a radix-2 FFT, renders spectrum/waterfall, exposes receiver controls, and exports a synthetic IQ capture. It does not enumerate USB devices, run external decoders or claim physical SDR support.
