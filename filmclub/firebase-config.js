// ============================================================
// FILMCLUB — Centrale configuratie
// ============================================================
export const FC_CONFIG = {
  firebase: {
    apiKey: "AIzaSyAvurwOpueqiCzzXxJt0Tti0CQcbJ_6HLE",
    authDomain: "filmclubbing.firebaseapp.com",
    projectId: "filmclubbing",
    appId: "1:694386952097:web:7518611f7029aff18a2de0"
  },
  tmdbKey: "41c122a2a49d6cadd953abd0df86d797",
  tmdbKeys: [
    "41c122a2a49d6cadd953abd0df86d797",
    "450e4f651e1c93e31383e20f8e731e5f"
  ],
  baseUrl: "https://riesdepies.github.io/filmclub"
};

if (typeof window !== "undefined") {
  window.FC_CONFIG = FC_CONFIG;
}

export default FC_CONFIG;
