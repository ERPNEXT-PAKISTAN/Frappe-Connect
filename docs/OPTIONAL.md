# Telegram / Firebase / AI / OCR

All optional. Default **disabled**. Phase 1 does not install or call them.

- Telegram, Firebase, Slack, Discord, SMTP: later messaging phases
- AI (OpenAI, Gemini, Claude, Ollama): Phase 15. This host has Ollama on `127.0.0.1:11434` with `qwen2.5-coder:3b`. Do not auto-enable. Do not pull models.
- OCR / Tesseract: Phase 16. Not installed on this host. Do not `apt install tesseract` unless the administrator selects OCR.
