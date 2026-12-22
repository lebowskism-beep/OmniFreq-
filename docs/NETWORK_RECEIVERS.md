# Network receiver integration

## Scope of this milestone

OmniFreq now discovers public KiwiSDR receivers through the AetherSDR HTTPS mirror at `https://cdn.aethersdr.com/kiwi.json`. The directory browser is not itself a streaming adapter. A station is listed only when it is online, not flagged, and its published `ext_api` value is greater than zero. Missing `ext_api` is treated as unknown and excluded, not silently converted to disabled or allowed.

The client validates schema 1, caps payload size at 32 MiB and receiver count at 20,000, and caches successful results for 30 minutes. It does not scrape the KiwiSDR origin or fall back to its legacy public HTML page. The mirror's published `fetched_at` age is advisory.

## Browser transport constraint

The hosted OmniFreq app is served over HTTPS. Browsers block active mixed content such as `fetch()` to HTTP endpoints and `ws://` WebSockets from a secure page; direct in-app connections therefore require HTTPS/WSS on the receiver side. The public directory schema documents receiver URLs in the `http://host[:port]` form, so a directory entry is not automatically a browser-connectable stream. Opening an HTTP receiver as a top-level page is different from embedding its insecure stream in OmniFreq.

The candidate `@fourscore/sdr` package is MIT-licensed in npm metadata and declares zero runtime dependencies, but its inspected Kiwi client constructs `http://` and `ws://` URLs. It is not a drop-in solution for the hosted HTTPS app without a transport-compatible endpoint. We will not adopt it blindly. A local companion gateway or separately operated, access-controlled TLS relay may be needed for HTTP-only stations; Vercel serverless functions will not be used as an arbitrary continuous-stream proxy.

## Provider boundary

The global `OmniFreqReceivers.providers` registry describes source capabilities and connection contracts:

- `kiwisdr`: secure WSS KiwiSDR external API adapter implemented for demodulated mono audio and S-meter metadata. It preserves reverse-proxy URL path prefixes, sends the public no-password auth token and client identity, waits for `audio_rate` before acknowledging audio initialization, and only reports receiving after an SND frame arrives. It rejects stereo/IQ and ADPCM frames rather than mis-decoding them. Waterfall and raw-IQ paths are not yet implemented.
- `web888`: compatible receiver protocol, supported by the same secure WSS audio adapter where the operator exposes the compatible endpoint and policy permits access.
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

The browser directory and first secure WSS audio adapter are implemented. The adapter has not yet been validated against a live WSS receiver in this environment. A public HTTPS candidate at `https://websdr.iks.tugraz.at/kw/` is listed as a KiwiSDR, and its `/kw/` reverse-proxy prefix must be retained in the WSS URL. Public directory entries are generally HTTP URLs; OmniFreq converts the selected host to a WSS attempt only after the user clicks the connection button. A failed TLS handshake is reported and there is no insecure fallback. Audio is demodulated receiver output, not raw IQ, so it is not fed into the raw-IQ spectrum pipeline. Waterfall, raw IQ, OpenWebRX IQ transport, and end-to-end Android Chrome testing remain pending.


## Browser CW decoder

The CW decoder is an optional browser-side DSP layer over the existing KiwiSDR demodulated audio path. It does not open a second receiver socket, alter the receiver's tuning, or claim access to raw IQ. Select CW demodulation, establish live audio, then start the decoder. Speed (WPM), expected audio pitch and detection threshold are adjustable. Decoded text is best-effort and should be checked against the audio; weak signals, QRM, fading and pitch drift can cause errors.
