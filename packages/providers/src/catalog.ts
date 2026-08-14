export type FieldKind = "text" | "url" | "number" | "boolean" | "select";

export type ConfigField = {
  key: string;
  label: string;
  kind: FieldKind;
  help?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
};

export type SecretField = {
  key: string;
  label: string;
};

export type IntegrationDefinition = {
  id: string;
  title: string;
  group: string;
  optional: boolean;
  implemented: boolean;
  phase: string;
  description: string;
  installHint?: string;
  configFields: ConfigField[];
  secretFields: SecretField[];
};

export const INTEGRATION_DEFINITIONS: IntegrationDefinition[] = [
  {
    id: "erpnext",
    title: "ERPNext",
    group: "ERPNext",
    optional: false,
    implemented: true,
    phase: "Phase 5",
    description:
      "Primary ERP connector. Use a dedicated API user such as frappe-connect@company.com — not Administrator.",
    installHint:
      "From Docker, 127.0.0.1 is the container. Use host.docker.internal or the LAN URL, plus the site name.",
    configFields: [
      { key: "baseUrl", label: "Base URL", kind: "url", placeholder: "http://host.docker.internal" },
      { key: "site", label: "Site", kind: "text", placeholder: "erp.example.com" },
      { key: "defaultCompany", label: "Default company", kind: "text" },
      { key: "timeoutMs", label: "Request timeout (ms)", kind: "number", placeholder: "30000" },
      { key: "verifySsl", label: "Verify HTTPS certificate", kind: "boolean" },
    ],
    secretFields: [
      { key: "apiKey", label: "API Key" },
      { key: "apiSecret", label: "API Secret" },
    ],
  },
  {
    id: "n8n",
    title: "n8n",
    group: "n8n",
    optional: true,
    implemented: false,
    phase: "Phase 10",
    description: "Optional automation. Frappe-Connect does not require n8n.",
    installHint: "Point at an existing n8n URL later. This app will not install or modify n8n.",
    configFields: [
      { key: "baseUrl", label: "Base URL", kind: "url", placeholder: "http://host.docker.internal:5678" },
      { key: "webhookBaseUrl", label: "Webhook base URL", kind: "url" },
      { key: "timeoutMs", label: "Timeout (ms)", kind: "number", placeholder: "30000" },
      { key: "verifySsl", label: "Verify SSL", kind: "boolean" },
    ],
    secretFields: [
      { key: "apiKey", label: "API Key" },
      { key: "webhookSecret", label: "Webhook Secret" },
    ],
  },
  {
    id: "waha",
    title: "WAHA",
    group: "WhatsApp",
    optional: true,
    implemented: false,
    phase: "Phase 7",
    description: "Optional unofficial WhatsApp HTTP API. Not required. Unofficial approach.",
    installHint: "WAHA is not installed by Frappe-Connect. Configure an existing service URL later.",
    configFields: [
      { key: "baseUrl", label: "Base URL", kind: "url", placeholder: "http://host.docker.internal:3100" },
      { key: "defaultSession", label: "Default session", kind: "text" },
      { key: "engine", label: "Engine", kind: "text", placeholder: "WEBJS" },
      { key: "timeoutMs", label: "Timeout (ms)", kind: "number" },
      { key: "verifySsl", label: "Verify SSL", kind: "boolean" },
    ],
    secretFields: [
      { key: "apiKey", label: "API Key" },
      { key: "webhookSecret", label: "Webhook Secret" },
    ],
  },
  {
    id: "webjs",
    title: "whatsapp-web.js",
    group: "WhatsApp",
    optional: true,
    implemented: false,
    phase: "Phase 14",
    description: "Optional unofficial WhatsApp client. Puppeteer does not start unless this provider is enabled in a later phase.",
    configFields: [
      { key: "serviceUrl", label: "Service URL", kind: "url" },
      { key: "sessionName", label: "Session name", kind: "text" },
      { key: "browserExecutable", label: "Browser executable", kind: "text" },
      { key: "headless", label: "Headless", kind: "boolean" },
      { key: "autoReconnect", label: "Auto reconnect", kind: "boolean" },
    ],
    secretFields: [{ key: "apiKey", label: "API Key" }],
  },
  {
    id: "meta",
    title: "Meta Cloud API",
    group: "WhatsApp",
    optional: true,
    implemented: false,
    phase: "Phase 14",
    description: "Optional official WhatsApp Cloud API. Tokens are stored encrypted and never logged.",
    configFields: [
      { key: "phoneNumberId", label: "Phone number ID", kind: "text" },
      { key: "businessAccountId", label: "WhatsApp Business Account ID", kind: "text" },
      { key: "appId", label: "App ID", kind: "text" },
      { key: "apiVersion", label: "API version", kind: "text", placeholder: "v21.0" },
    ],
    secretFields: [
      { key: "accessToken", label: "Access Token" },
      { key: "appSecret", label: "App Secret" },
      { key: "webhookVerifyToken", label: "Webhook verify token" },
    ],
  },
  {
    id: "telegram",
    title: "Telegram",
    group: "Telegram",
    optional: true,
    implemented: false,
    phase: "Phase 11",
    description: "Optional. Multiple bots will be supported later.",
    configFields: [
      { key: "botName", label: "Bot name", kind: "text" },
      { key: "botUsername", label: "Bot username", kind: "text" },
      { key: "defaultChat", label: "Default chat", kind: "text" },
      { key: "allowedUsers", label: "Allowed users", kind: "text" },
      { key: "allowedGroups", label: "Allowed groups", kind: "text" },
    ],
    secretFields: [
      { key: "botToken", label: "Bot token" },
      { key: "webhookSecret", label: "Webhook secret" },
    ],
  },
  {
    id: "firebase",
    title: "Firebase",
    group: "Firebase",
    optional: true,
    implemented: false,
    phase: "Phase 12",
    description: "Optional push notifications. Private key material is encrypted at rest.",
    configFields: [
      { key: "projectId", label: "Project ID", kind: "text" },
      { key: "vapidPublicKey", label: "VAPID public key", kind: "text" },
      { key: "defaultTopic", label: "Default topic", kind: "text" },
    ],
    secretFields: [{ key: "serviceAccount", label: "Service account JSON" }],
  },
  {
    id: "email",
    title: "Email",
    group: "Email",
    optional: true,
    implemented: false,
    phase: "Phase 13",
    description: "Use ERPNext email later, or direct SMTP. Direct SMTP is not required.",
    configFields: [
      {
        key: "mode",
        label: "Mode",
        kind: "select",
        options: [
          { value: "erpnext", label: "Use ERPNext email" },
          { value: "smtp", label: "Direct SMTP" },
        ],
      },
      { key: "host", label: "SMTP host", kind: "text" },
      { key: "port", label: "SMTP port", kind: "number" },
      { key: "username", label: "Username", kind: "text" },
      { key: "encryption", label: "Encryption", kind: "text", placeholder: "starttls" },
      { key: "fromAddress", label: "From address", kind: "text" },
      { key: "fromName", label: "From name", kind: "text" },
    ],
    secretFields: [{ key: "password", label: "SMTP password" }],
  },
  {
    id: "slack",
    title: "Slack",
    group: "Slack",
    optional: true,
    implemented: false,
    phase: "Phase 13",
    description: "Optional webhook or bot mode.",
    configFields: [
      { key: "mode", label: "Mode", kind: "select", options: [
        { value: "webhook", label: "Webhook" },
        { value: "bot", label: "Bot" },
      ] },
      { key: "workspace", label: "Workspace", kind: "text" },
      { key: "defaultChannel", label: "Default channel", kind: "text" },
    ],
    secretFields: [
      { key: "webhookUrl", label: "Webhook URL" },
      { key: "botToken", label: "Bot token" },
      { key: "signingSecret", label: "Signing secret" },
    ],
  },
  {
    id: "discord",
    title: "Discord",
    group: "Discord",
    optional: true,
    implemented: false,
    phase: "Phase 13",
    description: "Simple webhook mode does not require a bot.",
    configFields: [
      { key: "applicationId", label: "Application ID", kind: "text" },
      { key: "guildId", label: "Guild ID", kind: "text" },
      { key: "defaultChannel", label: "Default channel", kind: "text" },
    ],
    secretFields: [
      { key: "webhookUrl", label: "Webhook URL" },
      { key: "botToken", label: "Bot token" },
    ],
  },
  {
    id: "webhooks",
    title: "Webhooks",
    group: "Webhooks",
    optional: true,
    implemented: false,
    phase: "Phase 6",
    description: "Incoming and outgoing webhook destinations will be managed here later.",
    configFields: [{ key: "signingRequired", label: "Require signatures", kind: "boolean" }],
    secretFields: [{ key: "signingSecret", label: "Default signing secret" }],
  },
  {
    id: "ai",
    title: "AI",
    group: "AI",
    optional: true,
    implemented: false,
    phase: "Phase 15",
    description: "AI is optional and disabled by default. Core Frappe-Connect does not depend on it.",
    installHint: "Ollama is not installed by this application. Do not pull models from here.",
    configFields: [
      {
        key: "provider",
        label: "Provider",
        kind: "select",
        options: [
          { value: "", label: "Disabled" },
          { value: "openai", label: "OpenAI" },
          { value: "gemini", label: "Gemini" },
          { value: "claude", label: "Claude" },
          { value: "ollama", label: "Ollama" },
        ],
      },
      { key: "model", label: "Model", kind: "text" },
      { key: "baseUrl", label: "Base URL (optional / Ollama)", kind: "url", placeholder: "http://host.docker.internal:11434" },
      { key: "timeoutMs", label: "Timeout (ms)", kind: "number" },
      { key: "maxOutputTokens", label: "Max output tokens", kind: "number" },
    ],
    secretFields: [{ key: "apiKey", label: "API key" }],
  },
  {
    id: "ocr",
    title: "OCR",
    group: "OCR",
    optional: true,
    implemented: false,
    phase: "Phase 16",
    description: "OCR is optional. Tesseract is not started unless this provider is enabled later.",
    installHint: "Tesseract OCR is optional. The web app will not run sudo to install it.",
    configFields: [
      { key: "executablePath", label: "Executable path", kind: "text", placeholder: "/usr/bin/tesseract" },
      { key: "languages", label: "Languages", kind: "text", placeholder: "eng,urd" },
      { key: "maximumPages", label: "Maximum pages", kind: "number" },
      { key: "maximumFileSizeMb", label: "Maximum file size (MB)", kind: "number" },
      { key: "timeoutMs", label: "Timeout (ms)", kind: "number" },
    ],
    secretFields: [],
  },
];

export function getIntegrationDefinition(id: string): IntegrationDefinition | undefined {
  return INTEGRATION_DEFINITIONS.find((item) => item.id === id);
}

export const SETTINGS_NAV = [
  { id: "general", label: "General" },
  { id: "deployment", label: "Deployment" },
  { id: "erpnext", label: "ERPNext" },
  { id: "n8n", label: "n8n" },
  { id: "waha", label: "WhatsApp / WAHA" },
  { id: "webjs", label: "WhatsApp / web.js" },
  { id: "meta", label: "WhatsApp / Meta" },
  { id: "telegram", label: "Telegram" },
  { id: "firebase", label: "Firebase" },
  { id: "email", label: "Email" },
  { id: "slack", label: "Slack" },
  { id: "discord", label: "Discord" },
  { id: "webhooks", label: "Webhooks" },
  { id: "ai", label: "AI" },
  { id: "ocr", label: "OCR" },
  { id: "database", label: "Database" },
  { id: "queue", label: "Queue" },
  { id: "storage", label: "Storage" },
  { id: "security", label: "Security" },
  { id: "logging", label: "Logging" },
  { id: "backup", label: "Backup" },
  { id: "advanced", label: "Advanced" },
] as const;
