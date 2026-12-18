/* ============ Destino Cruzado — animações ============ */
(() => {
  const raiz = document.documentElement;
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = t => t * t * (3 - 2 * t);

  /* ---------- rolagem suave ---------- */
  let lenis = null;
  if (window.Lenis && !reduzido) {
    lenis = new Lenis({ duration: 1.25, smoothWheel: true });
    window.rolagemSuave = lenis;
    const loop = t => { lenis.raf(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
      const alvo = document.querySelector(a.getAttribute("href"));
      if (alvo) { e.preventDefault(); lenis.scrollTo(alvo, { duration: 2.2 }); }
    }));
  }

  /* ---------- título letra por letra ---------- */
  let atraso = 0;
  document.querySelectorAll("[data-letras]").forEach(linha => {
    const txt = linha.textContent;
    linha.textContent = "";
    [...txt].forEach(ch => {
      const s = document.createElement("span");
      s.className = "letra";
      s.textContent = ch;
      s.style.transitionDelay = (1.9 + atraso) + "s";
      atraso += 0.09;
      linha.appendChild(s);
    });
  });

  /* ---------- manifesto palavra por palavra ---------- */
  const palavras = [];
  document.querySelectorAll("[data-palavras]").forEach(el => {
    const ps = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    ps.forEach((w, i) => {
      const s = document.createElement("span");
      s.className = "palavra";
      const limpa = w.toLowerCase().replace(/[^a-zà-ú]/g, "");
      if (["fogo", "separou"].includes(limpa)) s.classList.add("fogo");
      if (["luz", "apagam", "promessas"].includes(limpa)) s.classList.add("luz");
      s.textContent = w;
      el.appendChild(s);
      if (i < ps.length - 1) el.appendChild(document.createTextNode(" "));
      palavras.push(s);
    });
  });

  /* ---------- escada em zigue-zague dentro do farol ---------- */
  const escada = document.getElementById("escada");
  const pontoSubindo = document.getElementById("subindo");
  (() => {
    const larg = y => { const f = (500 - y) / 380; return { e: 62 + 14 * f + 6, d: 138 - 14 * f - 6 }; };
    let d = "", y = 492, lado = 0;
    const lances = 13, passo = (492 - 126) / lances;
    const l0 = larg(y); d += `M${l0.e + 4},${y}`;
    for (let i = 1; i <= lances; i++) {
      y -= passo; const l = larg(y);
      d += ` L${lado ? l.e + 4 : l.d - 4},${y.toFixed(1)}`;
      lado = 1 - lado;
    }
    escada.setAttribute("d", d);
  })();
  const compEscada = escada.getTotalLength();

  /* ---------- bússola: marcas ---------- */
  const marcas = document.getElementById("marcas");
  for (let i = 0; i < 72; i++) {
    const a = i * 5 * Math.PI / 180, r1 = i % 2 ? 166 : 158, r2 = 176;
    const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
    l.setAttribute("x1", 200 + r1 * Math.sin(a)); l.setAttribute("y1", 200 - r1 * Math.cos(a));
    l.setAttribute("x2", 200 + r2 * Math.sin(a)); l.setAttribute("y2", 200 - r2 * Math.cos(a));
    marcas.appendChild(l);
  }
  const agulha = document.getElementById("agulha");

  /* ---------- céu: estrelas + brasas ---------- */
  const cv = document.getElementById("ceu");
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1, estrelas = [], brasas = [], fogo = 0, rolagem = 0;
  function redimensiona() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr;
    const n = Math.round(innerWidth * innerHeight / 2600);
    estrelas = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: (Math.random() ** 3 * 1.6 + .3) * dpr,
      f: Math.random() * Math.PI * 2, v: .4 + Math.random() * 1.4, prof: Math.random()
    }));
  }
  redimensiona();
  addEventListener("resize", () => { redimensiona(); atualiza(); });

  function novaBrasa() {
    return { x: W * (.2 + Math.random() * .6), y: H + 10, vx: (Math.random() - .5) * .6 * dpr,
      vy: -(0.6 + Math.random() * 1.8) * dpr, r: (Math.random() * 2.2 + .6) * dpr, vida: 1, dec: .002 + Math.random() * .004,
      cor: Math.random() < .5 ? "255,140,60" : (Math.random() < .5 ? "255,200,110" : "255,90,40") };
  }

  let t0 = performance.now();
  function desenha(t) {
    const dt = Math.min(50, t - t0) / 16.7; t0 = t;
    ctx.clearRect(0, 0, W, H);
    // estrelas com paralaxe e cintilação
    for (const s of estrelas) {
      const y = (s.y - rolagem * dpr * (0.02 + s.prof * 0.06)) % H;
      const yy = y < 0 ? y + H : y;
      const a = (.45 + .55 * Math.sin(t / 1000 * s.v + s.f)) * (1 - fogo * .5);
      ctx.globalAlpha = a; ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(s.x, yy, s.r, 0, 7); ctx.fill();
    }
    // brasas subindo
    const alvo = reduzido ? 0 : Math.round(fogo * 140);
    while (brasas.length < alvo) brasas.push(novaBrasa());
    for (let i = brasas.length - 1; i >= 0; i--) {
      const b = brasas[i];
      b.x += (b.vx + Math.sin(t / 700 + i) * .3 * dpr) * dt; b.y += b.vy * dt; b.vida -= b.dec * dt;
      if (b.vida <= 0 || b.y < -20) { if (brasas.length > alvo) brasas.splice(i, 1); else brasas[i] = novaBrasa(); continue; }
      ctx.globalAlpha = b.vida * Math.min(1, fogo * 1.5);
      ctx.fillStyle = `rgb(${b.cor})`; ctx.shadowColor = `rgb(${b.cor})`; ctx.shadowBlur = 10 * dpr;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    requestAnimationFrame(desenha);
  }
  requestAnimationFrame(desenha);

  /* ---------- motor das cenas ---------- */
  const cenas = [...document.querySelectorAll("[data-cena]")];
  const barra = document.querySelector(".progresso span");
  const ano = document.getElementById("ano");
  const degrau = document.getElementById("degrau");
  const palcoFarol = document.querySelector(".cena-farol");
  const trilho = document.getElementById("trilho");
  const faixas = [...document.querySelectorAll(".faixa-linha")];
  const livro = document.querySelector(".livro-corpo");
  const secLivro = document.getElementById("livro");
  let mouseX = 0, mouseY = 0;

  function falas(cena, p) {
    cena.querySelectorAll("[data-de]").forEach(el => {
      el.classList.toggle("on", p >= +el.dataset.de && p < +el.dataset.ate);
    });
  }

  const acoes = {
    titulo() {},
    fogo(p, c) { falas(c, p); },
    separacao(p) {
      ano.textContent = 2014 + Math.round(limita((p - .1) / .75) * 12);
    },
    farol(p, c) {
      falas(c, p);
      const n = Math.round(limita(p / .97) * 118);
      degrau.textContent = n;
      const pt = escada.getPointAtLength(compEscada * limita(p / .97));
      pontoSubindo.setAttribute("cx", pt.x); pontoSubindo.setAttribute("cy", pt.y);
      palcoFarol.classList.toggle("acesa", p > .9);
    },
    segredos(p) {
      const dist = trilho.scrollWidth - innerWidth;
      trilho.style.transform = `translate3d(${-dist * suave(limita((p - .05) / .9))}px,0,0)`;
    },
    bussola(p, c) {
      falas(c, p);
      // gira várias voltas, hesita e encontra o norte
      const e = suave(limita(p / .85));
      const ang = (1 - e) * 1260 + Math.sin(p * 30) * 8 * (1 - e);
      agulha.setAttribute("transform", `rotate(${ang.toFixed(2)} 200 200)`);
    },
    manifesto(p) {
      const n = Math.round(limita((p - .05) / .8) * palavras.length);
      palavras.forEach((w, i) => w.classList.toggle("acesa", i < n));
    }
  };

  function atualiza() {
    const vh = innerHeight;
    rolagem = scrollY;
    const total = document.documentElement.scrollHeight - vh;
    barra.style.transform = `scaleX(${limita(scrollY / total)})`;

    let fogoAlvo = 0;
    for (const c of cenas) {
      const r = c.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const p = limita(-r.top / (c.offsetHeight - vh));
      c.style.setProperty("--p", p.toFixed(4));
      acoes[c.dataset.cena]?.(p, c);
      if (c.dataset.cena === "fogo") fogoAlvo = Math.max(fogoAlvo, r.top <= 0 ? limita((p - .2) / .25) : 0);
      if (c.dataset.cena === "separacao" && r.top < vh) fogoAlvo = Math.max(fogoAlvo, r.top > 0 ? 1 : limita(1 - p * 3));
    }
    fogo = fogoAlvo;
    raiz.style.setProperty("--fogo", fogo.toFixed(3));

    // faixas de texto andam em sentidos opostos
    faixas.forEach(f => {
      const r = f.getBoundingClientRect();
      const v = +f.dataset.velocidade;
      f.style.transform = `translate3d(${((r.top - vh) * .45 * v) - (v < 0 ? 0 : f.scrollWidth * .35)}px,0,0)`;
    });

    // livro entra girando
    const rl = secLivro.getBoundingClientRect();
    const pl = suave(limita((vh - rl.top) / (vh * .9)));
    livro.style.setProperty("--o", pl.toFixed(3));
    livro.style.setProperty("--s", (.75 + .25 * pl).toFixed(3));
    livro.style.setProperty("--ry", (-70 + 52 * pl + mouseX * 14).toFixed(2) + "deg");
    livro.style.setProperty("--rx", (8 - 4 * pl - mouseY * 10).toFixed(2) + "deg");
    livro.style.setProperty("--brilho", (100 - pl * 100 + mouseX * 30).toFixed(1) + "%");
  }

  let pedido = false;
  const agenda = () => { if (!pedido) { pedido = true; requestAnimationFrame(() => { pedido = false; atualiza(); }); } };
  addEventListener("scroll", agenda, { passive: true });
  if (lenis) lenis.on("scroll", agenda);

  // inclinação do livro com o mouse
  document.getElementById("livro3d").addEventListener("pointermove", e => {
    const r = e.currentTarget.getBoundingClientRect();
    mouseX = (e.clientX - r.left) / r.width - .5; mouseY = (e.clientY - r.top) / r.height - .5; agenda();
  });
  document.getElementById("livro3d").addEventListener("pointerleave", () => { mouseX = mouseY = 0; agenda(); });

  /* ---------- textos que surgem ao aparecer ---------- */
  const revela = document.querySelectorAll(".livro-texto > *, .autor > *");
  revela.forEach((el, i) => { el.classList.add("revela"); el.style.transitionDelay = (i % 8) * 0.08 + "s"; });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visivel"); io.unobserve(e.target); } }),
    { threshold: .15 });
  revela.forEach(el => io.observe(el));

  /* ---------- abertura ---------- */
  atualiza();
  const comeca = () => setTimeout(() => raiz.classList.add("pronto"), 200);
  if (document.readyState === "complete") comeca(); else addEventListener("load", comeca);
})();
