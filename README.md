# Doorchain

A step-free connection checker built on the [Cognizant Open Agentic Web runtime](https://github.com/cognizant-ai-labs/agentic-web). See [the design and evidence](PLAN.md).

## Browser interoperability check

Install Node 22+ and Google Chrome. Run `npm ci` and `npm run bridge` with ports 4310–4312 free. This builds three networks with the reference builder. Playwright drives a fresh Chrome profile and Cognizant's scripted model router. Only the model and test evidence endpoint are fixtures. The manifests, browser runtime, consent card, independent origins, action frame and tool calls are real. The check fails on pre-consent venue traffic, any venue contact after denial, missing bridge execution or failure to return changed evidence.

For a separate local inference check run `OLLAMA_HOST=127.0.0.1:11479 OLLAMA_ORIGINS=http://127.0.0.1:4310 ollama serve` with mistral:latest installed, then `LOCAL_MODEL=1 npm run bridge`. Model tool selection can vary. Never commit keys.

Original Doorchain code is licensed under Apache-2.0. [Third-party attribution](vendor/README.md).

The local inference test uses a test-only Ollama JSON-schema adapter, one read per network. Mistral chooses the function name from the runtime catalog and summarizes actual results. The adapter supplies the test request arguments and converts replies to streaming tool calls. This does not establish reliable native Mistral tool use. The website uses the unmodified provider protocol.
