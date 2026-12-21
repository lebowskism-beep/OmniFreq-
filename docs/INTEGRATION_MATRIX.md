# Integration and Verification Matrix

| Capability | State | Evidence / next verification |
|---|---|---|
| Virtual RF carrier generation | Implemented (simulated) | Browser-side deterministic carrier set with randomized noise floor |
| FFT spectrum rendering | Implemented (simulated) | Radix-2 FFT and canvas trace |
| Waterfall rendering | Implemented (simulated) | Rolling spectrum history canvas |
| Tuning / sample-rate / gain / bandwidth controls | Implemented (simulated) | UI state updates and synthetic spectrum model |
| Browser audio monitor | Implemented (synthetic tone) | Web Audio oscillator; not an RF demodulator |
| Frequency bookmarks | Implemented (session-only) | Add, tune and remove by context menu |
| Virtual band scan | Implemented (simulated) | Scans synthetic 88–108 MHz carriers |
| IQ export | Implemented (synthetic) | Complex float32 little-endian samples; not an antenna capture |
| Antenna wavelength calculator | Implemented | Free-space ideal calculations |
| Free-space path loss | Implemented | Standard ideal FSPL calculation |
| USB hardware enumeration | Not implemented | Requires native Windows service and driver installation |
| SoapySDR adapters | Planned | Must test per driver/device/OS combination |
| GNU Radio integration | Planned | Windows packaging and ABI compatibility review required |
| ADS-B / AIS / rtl_433 / satellite decoders | Planned | Each engine needs licensing, security and end-to-end validation |
| SigMF metadata pair support | Planned | Define metadata schema and round-trip tests |
| Plugin installation/update manager | Planned | Signed manifests, hash verification, permissions and rollback |
| Windows installer | Not implemented | Native service, signing and driver setup remain external blockers |

No physical SDR model is marked detected, accessible or verified. All receiver measurements in this milestone are virtual.
