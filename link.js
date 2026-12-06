// Links curtos das creators (falativa.com/est, /btz, /anj, /isd) e o botão da loja.
//
// Na página de um link (o <script> tem data-code): conta o clique no servidor e leva a
// pessoa adiante. iPhone vai direto para a App Store com a etiqueta da creator (`ct`), que
// a Apple mostra em App Store Connect > Analytics > Acquisition > Campaigns. Android e
// computador vão para a página inicial, que guarda o código e põe a etiqueta no botão.
// Quando o app sair na Google Play, ligar PLAY: o Android passa a ir direto para lá, com
// o código no UTM do `referrer` (a Play Console mostra em Aquisição de usuários).
//
// Na página inicial (sem data-code): se a pessoa veio de um link (?c=est), o botão da App
// Store leva a etiqueta dela.
(function () {
  const SERVER = "https://zyohgepyisasziwzbtqp.supabase.co";
  // A chave pública (anon) do projeto, a mesma que vai dentro do app.
  const PUBLIC_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp5b2hnZXB5aXNhc3ppd3pidHFwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUxMDkwNzgsImV4cCI6MjExMDY4NTA3OH0.Qpl4Di90amawlexJFLsLNHGCcw2PqKAXCKuW0LLxbGU";
  const APP_ID = "6836835028";
  const PROVIDER = "128155794"; // `pt` da conta de desenvolvedor, do gerador de link da Apple
  const PLAY = false;

  const appStore = (code) => code
    ? `https://apps.apple.com/app/apple-store/id${APP_ID}?pt=${PROVIDER}&ct=${encodeURIComponent(code)}&mt=8`
    : `https://apps.apple.com/br/app/falativa/id${APP_ID}`;
  const play = (code) => "https://play.google.com/store/apps/details?id=com.falativa.app" +
    (code ? "&referrer=" + encodeURIComponent(`utm_source=${code}&utm_medium=bio&utm_campaign=creators`) : "");

  const valid = (code) => /^[a-z0-9]{2,12}$/.test(code || "");
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);

  const code = document.currentScript && document.currentScript.dataset.code;
  const platform = ios ? "ios" : android ? "android" : "outro";

  // Visita ao site (funil da /equipe): conta uma vez por visita, e diz se é a primeira
  // vez deste navegador. Só um marcador no próprio navegador, nada que identifique a pessoa.
  let primeiraDaVisita = true, nova = false;
  try {
    primeiraDaVisita = sessionStorage.getItem("falativa.visita") !== "1";
    sessionStorage.setItem("falativa.visita", "1");
    nova = localStorage.getItem("falativa.visitou") !== "1";
    localStorage.setItem("falativa.visitou", "1");
  } catch (_) {}
  const rpc = (fn, body) => fetch(`${SERVER}/rest/v1/rpc/${fn}`, {
    method: "POST",
    keepalive: true,
    headers: { apikey: PUBLIC_KEY, Authorization: `Bearer ${PUBLIC_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {});

  if (code) {
    // Página de um link: conta (uma vez por visita) e segue.
    const destino = ios ? appStore(code) : android && PLAY ? play(code) : "/?c=" + code;
    const seguir = () => location.replace(destino);
    const chave = "falativa.click." + code;
    let jaContou = false;
    try { jaContou = sessionStorage.getItem(chave) === "1"; sessionStorage.setItem(chave, "1"); } catch (_) {}
    if (jaContou) return seguir();
    const conta = rpc("team_link_click", { p_code: code, p_platform: platform, p_new: nova });
    // Nunca segura a pessoa: no máximo 800 ms esperando o servidor.
    Promise.race([conta, new Promise((r) => setTimeout(r, 800))]).then(seguir);
    return;
  }

  // Página inicial: conta a visita (se a pessoa não veio agora de um link, que já contou).
  if (primeiraDaVisita) rpc("team_site_visit", { p_platform: platform, p_new: nova });

  // O botão leva a etiqueta de quem trouxe a pessoa.
  let veio = new URLSearchParams(location.search).get("c");
  try {
    if (valid(veio)) sessionStorage.setItem("falativa.code", veio);
    else veio = sessionStorage.getItem("falativa.code");
  } catch (_) {}
  if (!valid(veio)) return;
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("a[data-loja='apple']").forEach((a) => { a.href = appStore(veio); });
    document.querySelectorAll("a[data-loja='google']").forEach((a) => { a.href = play(veio); });
  });
})();
