# Network receiver integration

## Scope of this milestone

OmniFreq now discovers public KiwiSDR receivers through the AetherSDR HTTPS mirror at `https://cdn.aethersdr.com/kiwi.json`. The directory browser is not itself a streaming adapter. A station is listed only when it is online, not flagged, and its published `ext_api` value is greater than zero. Missing `ext_api` is treated as unknown and excluded, not silently converted to disabled or allowed.

The client validates schema 1, caps payload size at 32 MiB and receiver count at 20,000, and caches successful results for 30 minutes. It does not scrape the KiwiSDR origin or fall back to its legacy public HTML page. The mirror's published `fetched_at` age is advisory.

## Browser transport constraint

The hosted OmniFreq app is served over HTTPS. Browsers block active mixed content such as `fetch()` to HTTP endpoints and `ws://` WebSockets from a secure page; direct in-app connections therefore require HTTPS/WSS on the receiver side. The public directory schema documents receiver URLs in the `http://host[:port]` form, so a directory entry is not automatically a browser-connectable stream. Opening an HTTP receiver as a top-level page is different from embedding its insecure stream in OmniFreq.

The candidate `@fourscore/sdr` package is MIT-licensed in npm metadata and declares zero runtime dependencies, but its inspected Kiwi client constructs `http://` and `ws://` URLs. It is not a drop-in solution for the hosted HTTPS app without a transport-compatible endpoint. We will not adopt it blindly. A local companion gateway or separately operated, access-controlled TLS relay may be needed for HTTP-only stations; Vercel serverless functions will not be used as an arbitrary continuous-stream proxy.

## Provider boundary

The global `OmniFreqReceivers.providers` registry describes source capabilities and connection contracts:

- `kiwisdr`: native KiwiSDR WebSocket external API. The next implementation step is a protocol-audited adapter that consumes audio, waterfall and S-meter data.
- `web888`: compatible receiver protocol, subject to the same external-access policy.
- `openwebrx-iq`: only an operator-enabled, documented rtl_tcp-compatible IQ stream. It is not inferred from the existence of an OpenWebRX web page.
- `soapy-local`: existing loopback SoapySDR bridge carrying raw CF32 IQ.

Audio, waterfall and raw IQ are distinct data products. A demodulated audio stream must never be labeled or passed through as raw IQ. DSP features must declare the input domain they require.

## Operator respect and safety

- Exclude receivers with `ext_api = 0`, missing `ext_api`, offline status or origin `flagged` status.
- Do not bypass browser-only access gates, receiver passwords, channel limits or connection denial.
- Do not poll the directory more often than its 30-minute cache policy.
- Connect only after explicit user selection.
- All receiver operations remain receive-only. No transmit, jamming, spoofing or unauthorized interception features.
- Do not route arbitrary public receiver streams through Vercel serverless functions.

## Current validation boundary

The directory fetch and policy-aware picker are implemented in the browser. This milestone does not claim a live remote audio/IQ session. The KiwiSDR/Web-888 protocol adapter, OpenWebRX IQ transport, and end-to-end Android Chrome stream test remain pending.
