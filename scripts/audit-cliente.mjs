/**
 * Auditoria automatizada da área do cliente.
 *
 * Sobe o Edge em modo headless, entra na conta demo, percorre as rotas do menu,
 * mede navegação, acessibilidade (axe-core), legibilidade e captura telas em
 * desktop (1440) e celular (390).
 *
 * Uso:
 *   1. npm run dev (porta 8080)
 *   2. node scripts/audit-cliente.mjs
 *
 * Não instala dependência: usa o Edge já presente no Windows e o protocolo
 * DevTools. As capturas ficam em `.audit/` (fora do Git) e são descartáveis.
 */
import { spawn } from "node:child_process";
import { mkdir, rm, writeFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.env.AUDIT_BASE ?? "http://localhost:8080";
const PORT = Number(process.env.AUDIT_CDP_PORT ?? 9333);
const OUT = join(process.cwd(), ".audit");

const EDGE = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => existsSync(p));

if (!EDGE) {
  console.error("Edge não encontrado. Ajuste o caminho em scripts/audit-cliente.mjs.");
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForJson(url, timeout = 30_000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try {
      const response = await fetch(url);
      if (response.ok) return response.json();
    } catch {
      // ainda subindo
    }
    await sleep(250);
  }
  throw new Error(`DevTools não respondeu em ${url}`);
}

function connect(wsUrl) {
  const socket = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const events = new Map();
  const ready = new Promise((resolve, reject) => {
    socket.addEventListener("open", () => resolve());
    socket.addEventListener("error", () => reject(new Error("Falha no WebSocket do DevTools")));
  });
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
      return;
    }
    if (message.method) {
      const list = events.get(message.method) ?? [];
      list.forEach((handler) => handler(message.params));
    }
  });
  return {
    ready,
    send(method, params = {}) {
      id += 1;
      const current = id;
      return new Promise((resolve, reject) => {
        pending.set(current, { resolve, reject });
        socket.send(JSON.stringify({ id: current, method, params }));
      });
    },
    on(method, handler) {
      events.set(method, [...(events.get(method) ?? []), handler]);
    },
    close() {
      socket.close();
    },
  };
}

const ROUTES = [
  { path: "/dashboard", name: "Resumo" },
  { path: "/reports", name: "Relatórios" },
  { path: "/publico", name: "Meu público" },
  { path: "/ai", name: "Insights" },
  { path: "/chat/assistente", name: "Assistente" },
  { path: "/inteligencia/instagram", name: "Instagram" },
  { path: "/campaigns", name: "Campanhas" },
  { path: "/campanha/criativo", name: "Criativos" },
  { path: "/campanha/nova", name: "Criar campanha" },
  { path: "/optimizations", name: "Aprovações" },
  { path: "/automacao/comentarios", name: "Comentários" },
  { path: "/ai/ajustes", name: "Regras" },
  { path: "/settings", name: "Perfil" },
  { path: "/conta/meta", name: "Conexões" },
  { path: "/saldo", name: "Plano" },
  { path: "/settings/notificacoes", name: "Notificações" },
];

async function main() {
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  const profileDir = join(tmpdir(), `sf-audit-${Date.now()}`);

  const browser = spawn(
    EDGE,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      "--remote-allow-origins=*",
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${profileDir}`,
      "--window-size=1440,900",
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  try {
    await waitForJson(`http://127.0.0.1:${PORT}/json/version`);
    const targets = await waitForJson(`http://127.0.0.1:${PORT}/json`);
    const page = targets.find((target) => target.type === "page");
    if (!page) throw new Error("Nenhuma aba disponível no Edge");

    const cdp = connect(page.webSocketDebuggerUrl);
    await cdp.ready;

    // Listeners são registrados uma única vez.
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Network.enable");
    await cdp.send("Log.enable");

    // Mede LCP/CLS desde o primeiro paint de cada navegação.
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `
        window.__vitals = { lcp: 0, cls: 0, long: 0 };
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) window.__vitals.lcp = Math.max(window.__vitals.lcp, entry.startTime);
          }).observe({ type: "largest-contentful-paint", buffered: true });
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) window.__vitals.cls += entry.value;
            }
          }).observe({ type: "layout-shift", buffered: true });
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) window.__vitals.long = Math.max(window.__vitals.long, entry.duration);
          }).observe({ type: "longtask", buffered: true });
        } catch {}
      `,
    });

    let consoleErrors = [];
    let failedRequests = [];
    cdp.on("Runtime.exceptionThrown", (params) => {
      consoleErrors.push(String(params.exceptionDetails?.exception?.description ?? params.exceptionDetails?.text ?? "exceção").slice(0, 260));
    });
    cdp.on("Runtime.consoleAPICalled", (params) => {
      if (params.type === "error") {
        consoleErrors.push(params.args.map((arg) => arg.value ?? arg.description ?? "").join(" ").slice(0, 300));
      }
    });
    cdp.on("Network.responseReceived", (params) => {
      if (params.response.status >= 400) {
        failedRequests.push(`${params.response.status} ${params.response.url}`);
      }
    });

    async function evaluate(expression, awaitPromise = true) {
      const result = await cdp.send("Runtime.evaluate", {
        expression,
        awaitPromise,
        returnByValue: true,
        userGesture: true,
      });
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.exception?.description ?? "erro na página");
      }
      return result.result.value;
    }

    async function navigate(path, settle = 1500) {
      consoleErrors = [];
      failedRequests = [];
      await cdp.send("Page.navigate", { url: `${BASE}${path}` });
      await sleep(settle);
    }

    async function login() {
      await navigate("/login", 1500);
      const result = await evaluate(`
        (async () => {
          const response = await fetch("/api/demo/login", { method: "POST", headers: { "content-type": "application/json" } });
          return { status: response.status, body: (await response.text()).slice(0, 160) };
        })()
      `);
      return result;
    }

    async function injectAxe() {
      const source = await readFile("scripts/axe-audit.js", "utf8");
      await cdp.send("Runtime.evaluate", { expression: source, returnByValue: false });
      return evaluate(`
        (async () => {
          if (!window.axe) return { error: "axe não carregou" };
          const result = await window.axe.run(document, {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] },
          });
          return {
            violations: result.violations.map((v) => ({
              id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help,
              sample: v.nodes[0]?.target?.join(" "),
            })),
            passes: result.passes.length,
          };
        })()
      `);
    }

    async function snapshot(name) {
      const shot = await cdp.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      console.log(`captura ${name}: ${shot.data.length} bytes`);
      await writeFile(join(OUT, `${name}.png`), Buffer.from(shot.data, "base64"));
    }

    /** Página inteira, para revisar o que fica abaixo da dobra. */
    async function snapshotFull(name) {
      const height = await evaluate(`Math.min(document.documentElement.scrollHeight, 6000)`);
      const shot = await cdp.send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: 1440, height, scale: 1 },
      });
      console.log(`captura ${name}: ${shot.data.length} bytes`);
      await writeFile(join(OUT, `${name}.png`), Buffer.from(shot.data, "base64"));
    }

    async function pageChecks() {
      return evaluate(`
        (() => {
          const visible = (el) => el && el.getClientRects().length > 0;
          const h1 = [...document.querySelectorAll("h1")].filter(visible);
          const aside = document.querySelector("aside");
          const main = document.querySelector("main");
          const small = [...document.querySelectorAll("p, span, li, a, button")]
            .filter(visible)
            .map((el) => parseFloat(getComputedStyle(el).fontSize))
            .filter((size) => Number.isFinite(size));
          const tiny = small.filter((size) => size < 13).length;
          const targets = [...document.querySelectorAll("a[href], button")].filter(visible);
          const nav = document.querySelector('nav[aria-label="Navegação principal"]');
          const firstNavItem = nav?.querySelector("a");
          const smallTargets = targets
            .map((el) => {
              const rect = el.getBoundingClientRect();
              return {
                text: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40),
                tag: el.tagName.toLowerCase(),
                w: Math.round(rect.width),
                h: Math.round(rect.height),
              };
            })
            .filter((item) => item.w < 24 || item.h < 24);
          return {
            title: document.title,
            finalUrl: location.pathname,
            h1: h1.map((el) => el.textContent.trim()),
            hasShell: Boolean(aside && main),
            horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            minFontSize: small.length ? Math.min(...small) : null,
            tinyTextNodes: tiny,
            targets: targets.length,
            smallTargets: smallTargets.length,
            smallTargetsDetail: smallTargets,
            navOverflow: nav ? Math.round(nav.scrollHeight - nav.clientHeight) : null,
            navItemHeight: firstNavItem ? Math.round(firstNavItem.getBoundingClientRect().height) : null,
            bodyBg: getComputedStyle(document.body).backgroundColor,
            primary: getComputedStyle(document.documentElement).getPropertyValue("--primary").trim(),
            lcp: Math.round(window.__vitals?.lcp ?? 0),
            longTask: Math.round(window.__vitals?.long ?? 0),
            cls: Number((window.__vitals?.cls ?? 0).toFixed(3)),
            text: document.body.innerText.slice(0, 400),
          };
        })()
      `);
    }

    const report = { base: BASE, login: null, routes: [], mobile: null, axe: {} };

    report.login = await login();
    if (report.login.status !== 200) {
      throw new Error(`Login demo falhou: ${JSON.stringify(report.login)}`);
    }

    // Desktop
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440, height: 900, deviceScaleFactor: 1, mobile: false,
    });

    for (const route of ROUTES) {
      await navigate(route.path);
      const checks = await pageChecks();
      report.routes.push({
        ...route,
        ...checks,
        consoleErrors,
        failedRequests: failedRequests.filter((url) => !url.includes("/_next/") || url.includes("404")),
      });
      await snapshot(`desktop-${route.path.replaceAll("/", "-").slice(1)}`);
    }

    // Navegação por clique dentro do menu: a casca não pode piscar nem recarregar.
    await navigate("/dashboard", 1600);
    await evaluate(`window.__spaMarker = "vivo"`);
    await evaluate(`
      (() => {
        const link = document.querySelector('nav[aria-label="Navegação principal"] a[href="/reports"]');
        if (!link) return "sem link";
        link.click();
        return "clicou";
      })()
    `);
    await sleep(1200);
    report.navegacao = await evaluate(`
      (() => ({
        caminho: location.pathname,
        h1: (document.querySelector("h1")?.textContent ?? "").trim(),
        casca: Boolean(document.querySelector("aside") && document.querySelector("main")),
        semRecarregar: window.__spaMarker === "vivo",
        focoNoTitulo: document.activeElement?.tagName === "H1",
        nomeDaPagina: document.title,
      }))()
    `);

    // Planos dentro de Plano e saldo: abre no lugar, sem sair da página.
    await navigate("/saldo", 1600);
    await evaluate(`
      (() => {
        const trigger = Array.from(document.querySelectorAll("button")).find((b) => /Ver planos disponíveis/i.test(b.textContent ?? ""));
        if (!trigger) return "sem botao";
        trigger.click();
        return "clicou";
      })()
    `);
    await sleep(900);
    report.planos = await evaluate(`
      (() => {
        const trigger = Array.from(document.querySelectorAll("button")).find((b) => /Ocultar planos/i.test(b.textContent ?? ""));
        const panel = document.getElementById("planos-disponiveis");
        return {
          caminho: location.pathname,
          expandiu: Boolean(panel),
          ariaExpanded: trigger?.getAttribute("aria-expanded") ?? null,
          cartoes: panel ? panel.querySelectorAll("article").length : 0,
          overflowHorizontal: panel ? Math.max(0, panel.scrollWidth - panel.clientWidth) : -1,
          altura: panel ? Math.round(panel.getBoundingClientRect().height) : 0,
          botoes: panel ? panel.querySelectorAll("button").length : 0,
        };
      })()
    `);
    await snapshot("desktop-saldo-planos");
    const panelBox = await evaluate(`
      (() => {
        const el = document.getElementById("planos-disponiveis");
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y + window.scrollY), width: Math.round(r.width), height: Math.round(r.height) };
      })()
    `);
    if (panelBox && panelBox.height > 0) {
      const shot = await cdp.send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
        clip: { ...panelBox, scale: 1 },
      });
      await writeFile(join(OUT, "planos-painel.png"), Buffer.from(shot.data, "base64"));
    }

    // Alternância Mensal/Anual dentro do painel.
    const yearlyClicked = await evaluate(`
      (() => {
        const button = Array.from(document.querySelectorAll("button")).find((b) => (b.textContent ?? "").trim() === "Anual");
        if (!button) return false;
        button.click();
        return true;
      })()
    `);
    await sleep(500);
    report.planos.anual = await evaluate(`
      (() => {
        const panel = document.getElementById("planos-disponiveis");
        const pressed = [...(panel?.querySelectorAll("button") ?? [])]
          .filter((b) => b.getAttribute("aria-pressed") === "true")
          .map((b) => (b.textContent ?? "").trim());
        return {
          pressed,
          precosAnuais: (panel?.innerText ?? "").match(/R\\$ [\\d.,]+\\/ano/g) ?? [],
        };
      })()
    `);
    report.planos.anual.clicou = yearlyClicked;
    const annualBox = await evaluate(`
      (() => {
        const el = document.getElementById("planos-disponiveis");
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y + window.scrollY), width: Math.round(r.width), height: Math.round(r.height) };
      })()
    `);
    if (annualBox && annualBox.height > 0) {
      const shot = await cdp.send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
        clip: { ...annualBox, scale: 1 },
      });
      await writeFile(join(OUT, "planos-painel-anual.png"), Buffer.from(shot.data, "base64"));
    }

    // Esc fecha o painel e devolve o foco ao botão que o abriu.
    await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await sleep(800);
    report.planosFechado = await evaluate(`
      (() => ({
        painel: Boolean(document.getElementById("planos-disponiveis")),
        focoNoBotao: /planos disponíveis/i.test(document.activeElement?.textContent ?? ""),
      }))()
    `);

    // O botão de escolher plano leva ao pagamento com o ciclo selecionado.
    await evaluate(`
      (() => {
        const trigger = Array.from(document.querySelectorAll("button")).find((b) => /Ver planos disponíveis/i.test(b.textContent ?? ""));
        trigger?.click();
        return Boolean(trigger);
      })()
    `);
    await sleep(900);
    await evaluate(`
      (() => {
        const button = Array.from(document.querySelectorAll("button")).find((b) => /Escolher Profissional/i.test(b.textContent ?? ""));
        button?.click();
        return Boolean(button);
      })()
    `);
    await sleep(1800);
    report.pagamento = await evaluate(`
      (() => ({
        caminho: location.pathname,
        busca: location.search,
        h1: (document.querySelector("h1")?.textContent ?? "").trim(),
        temFormulario: /Forma de pagamento|Pagamento seguro|Modo demonstração|Cartão/i.test(document.body.innerText),
        casca: Boolean(document.querySelector("aside") && document.querySelector("main")),
      }))()
    `);
    await snapshot("desktop-pagamento");

    // O que saiu de Configurações e de Plano e saldo não pode voltar.
    await navigate("/settings", 1500);
    report.remocoes = await evaluate(`
      (() => {
        const text = document.body.innerText;
        return {
          settingsTemPlanos: /Planos e assinatura/i.test(text),
          settingsTemMetaAds: /Integração com Meta Ads/i.test(text),
          settingsTemModoDeUso: /Como você quer usar/i.test(text),
          settingsTemCancelamento: /Cancelamento da assinatura/i.test(text),
        };
      })()
    `);
    await snapshot("desktop-settings");
    await snapshotFull("desktop-settings-completo");
    await navigate("/saldo", 1500);
    report.remocoes.saldoTemFormasDePagamento = await evaluate(
      `/Formas de pagamento/i.test(document.body.innerText)`,
    );
    await snapshotFull("desktop-saldo-completo");

    // axe em todas as telas do menu (evidência da régua de acessibilidade).
    for (const route of ROUTES) {
      await navigate(route.path, 1500);
      report.axe[route.path] = await injectAxe();
    }

    // Tema claro: mesma conta, só troca o cookie de aparência.
    await evaluate(`document.cookie = "atm-theme=light; path=/; max-age=31536000; samesite=lax"`);
    report.light = {};
    for (const path of ["/dashboard", "/saldo"]) {
      await navigate(path, 1600);
      const checks = await pageChecks();
      report.light[path] = {
        bodyBg: checks.bodyBg,
        horizontalOverflow: checks.horizontalOverflow,
        minFontSize: checks.minFontSize,
        smallTargets: checks.smallTargets,
      };
      if (path === "/saldo") {
        await evaluate(`
          (() => {
            const trigger = Array.from(document.querySelectorAll("button")).find((b) => /Ver planos disponíveis/i.test(b.textContent ?? ""));
            trigger?.click();
            return Boolean(trigger);
          })()
        `);
        await sleep(800);
        report.light.planosClaro = await evaluate(`
          (() => {
            const panel = document.getElementById("planos-disponiveis");
            return panel
              ? {
                  bodyBg: getComputedStyle(document.body).backgroundColor,
                  cartoes: panel.querySelectorAll("article").length,
                  overflowHorizontal: Math.max(0, panel.scrollWidth - panel.clientWidth),
                }
              : null;
          })()
        `);
        await snapshot("light-saldo-planos");
      } else {
        await snapshot(`light-${path.replaceAll("/", "-").slice(1)}`);
      }
    }
    await evaluate(`document.cookie = "atm-theme=dark; path=/; max-age=31536000; samesite=lax"`);

    // Celular
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 390, height: 844, deviceScaleFactor: 2, mobile: true,
    });
    await navigate("/dashboard", 1600);
    const mobileChecks = await pageChecks();
    const mobileAxe = await injectAxe();
    await snapshot("mobile-dashboard");
    await navigate("/saldo", 1600);
    report.mobile = { dashboard: mobileChecks, saldo: await pageChecks(), axe: mobileAxe };
    await snapshot("mobile-saldo");
    const mobileOpened = await evaluate(`
      (() => {
        const trigger = Array.from(document.querySelectorAll("button")).find((b) => /Ver planos disponíveis/i.test(b.textContent ?? ""));
        if (!trigger) return false;
        trigger.click();
        return true;
      })()
    `);
    await sleep(900);
    report.mobile.planos = await evaluate(`
      (() => {
        const panel = document.getElementById("planos-disponiveis");
        if (!panel) return null;
        const cards = [...panel.querySelectorAll("article")];
        return {
          abriu: true,
          cartoes: cards.length,
          larguraPainel: Math.round(panel.getBoundingClientRect().width),
          overflowHorizontal: Math.max(0, panel.scrollWidth - panel.clientWidth),
          menorCartao: cards.length ? Math.round(Math.min(...cards.map((c) => c.getBoundingClientRect().width))) : 0,
        };
      })()
    `);
    report.mobile.planosClick = mobileOpened;
    await snapshot("mobile-saldo-planos");

    await writeFile(join(OUT, "relatorio.json"), JSON.stringify(report, null, 2));

    const desktop = report.routes;
    console.log(JSON.stringify({
      login: report.login,
      rotas: desktop.map((route) => ({
        rota: route.path,
        nome: route.name,
        h1: route.h1,
        casca: route.hasShell,
        overflow: route.horizontalOverflow,
        menorFonte: route.minFontSize,
        alvosPequenos: route.smallTargets,
        lcp: route.lcp,
        longTask: route.longTask,
        erros: route.consoleErrors.length,
        falhasHttp: route.failedRequests.length,
      })),
      axe: Object.fromEntries(
        Object.entries(report.axe).map(([path, value]) => [
          path,
          (value.violations ?? []).map((v) => `${v.impact}:${v.id}(${v.nodes})`),
        ]),
      ),
      mobile: {
        h1: report.mobile.dashboard.h1,
        overflow: report.mobile.dashboard.horizontalOverflow,
        menorFonte: report.mobile.dashboard.minFontSize,
        alvosPequenos: report.mobile.dashboard.smallTargets,
        axe: (report.mobile.axe.violations ?? []).map((v) => `${v.impact}:${v.id}(${v.nodes})`),
        planos: report.mobile.planos,
      },
      temaClaro: report.light,
      navegacao: report.navegacao,
      planos: report.planos,
      planosFechado: report.planosFechado,
      remocoes: report.remocoes,
      capturas: `${OUT}`,
    }, null, 2));

    cdp.close();
  } finally {
    browser.kill();
    await rm(profileDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((error) => {
  console.error("FALHA:", error.message);
  process.exit(1);
});
