# Integration and Verification Matrix

| Capability | State | Evidence / next verification |
|---|---|---|
| SoapySDR bridge process | Implemented | Python local service, loopback-only listener |
| Device enumeration | Implemented, environment-dependent | SoapySDR.Device.enumerate(); requires native runtime and modules |
| Device open and capability probe | Implemented | Explicit user-selected SoapySDR device; capability query from actual driver |
| RX frequency / sample rate / bandwidth / gain | Implemented | SoapySDR RX setters |
| Complex float32 IQ acquisition | Implemented | setupStream(RX, CF32) and readStream |
| Browser live FFT spectrum | Implemented | FFT over received IQ frames; no signal generator |
| Browser live waterfall | Implemented | Rolling display of received IQ spectra |
| Local browser-to-bridge security | Implemented | Loopback bind, CORS origin allow-list, PNA preflight |
| RTL-SDR driver package route | Documented | Radioconda / SoapyRTLSDR; Windows WinUSB setup required |
| Physical RTL-SDR end-to-end validation | Not yet verified | Requires user hardware connected to target Windows PC |
| Other SoapySDR device families | Driver-dependent | Install matching module and verify enumeration/probe/stream |
| GNU Radio flowgraph integration | Planned | Next DSP engine integration |
| FM / AM / SSB / CW demodulation and audio | Not implemented | Real DSP chain required |
| ADS-B / AIS / rtl_433 / satellite decoders | Planned | Integrate and validate each independent engine |
| SigMF capture and metadata | Planned | Implement capture lifecycle and metadata round-trip |
| Plugin installation/update manager | Planned | Signed manifests, hashes, permissions and rollback |
| Windows signed installer / service management | Not implemented | Package and signing work remains |

**No simulator is loaded by the active UI.** No physical SDR model is marked verified until it has passed a real connected-device streaming test.
