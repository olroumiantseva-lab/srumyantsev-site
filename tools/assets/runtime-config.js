// Safe browser configuration only. Never put a private server key here.
window.__API_CONFIG__ = {
  workerUrl: "https://ded-pomogi-api.olroumiantseva.workers.dev",
  sourceSite: "ded",
};

// Compatibility alias for existing scripts during transition.
window.__SUPABASE_CONFIG__ = {
  url: "https://ded-pomogi-api.olroumiantseva.workers.dev",
  publishableKey: "",
  analysisFunction: "api/preview",
  previewFunction: "api/preview",
  paymentFunction: "api/checkout",
  paymentProductId: "doc_explain_299",
  sourceSite: "ded",
};
