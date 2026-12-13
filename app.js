(function () {
  const D = window.ZIYA_DATA;
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;

  const state = {
    stars: 45,
    readStories: new Set(),
    quizDone: false,
    quizStep: 0,
    quizScores: { ultra: 0, hybrid: 0, memory: 0, light: 0, dual: 0 },
    lastQuizRecommendation: null,
    xrayModel: "ultra",
    xrayExploded: true,
    selectedLayerIdx: 0,
    catalogCat: "all",
    cart: [],
    selectedSoundMins: 15
  };

  // Format Persian currency
  function fmtToman(n) {
    return Number(n || 0).toLocaleString("fa-IR") + " تومان";
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function addStars(amount, reason) {
    state.stars += amount;
    document.getElementById("starsCount").textContent = state.stars;
    document.getElementById("clubStarsBig").textContent = `${state.stars} ستاره`;
    showToast(`⭐ +${amount} ستاره خواب (${reason})`);
  }

  // Telegram WebApp Init
  function initTelegram() {
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      const user = tg.initDataUnsafe && tg.initDataUnsafe.user;
      if (user && user.first_name) {
        document.getElementById("headerSubtitle").textContent =
          `خوش اومدی ${user.first_name} • استودیو خواب ضیا پلاس`;
      }
      if (tg.colorScheme === "dark") {
        document.body.classList.remove("theme-day");
        document.body.classList.add("theme-night");
        document.getElementById("themeToggleBtn").textContent = "☀️";
      }
      if (tg.platform && tg.platform !== "unknown") {
        const tb = document.getElementById("desktopToolbar");
        if (tb) tb.style.display = "none";
      }
    } catch (_) {}
  }

  // Navigation
  function switchTab(tabName, toolSubView = null) {
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));

    const panel = document.getElementById(`tab-${tabName}`);
    const navBtn = document.querySelector(`.nav-item[data-tab="${tabName}"]`);
    if (panel) panel.classList.add("active");
    if (navBtn) navBtn.classList.add("active");
    document.getElementById("appMain").scrollTop = 0;

    if (tabName === "tools" && toolSubView) {
      switchToolView(toolSubView);
    }
  }

  function switchToolView(viewName) {
    document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tool-view").forEach((v) => v.classList.remove("active"));
    const btn = document.querySelector(`.seg-btn[data-tool-view="${viewName}"]`);
    const view = document.getElementById(`tool-${viewName}`);
    if (btn) btn.classList.add("active");
    if (view) view.classList.add("active");
  }

  // Render Live Trust Feed
  function renderTrustFeed() {
    const el = document.getElementById("trustFeed");
    el.innerHTML = D.trustFeed
      .map(
        (item) => `
      <div class="feed-item">
        <div class="feed-top">
          <strong>${item.title}</strong>
          <span class="feed-time">${item.time}</span>
        </div>
        <p>${item.text}</p>
      </div>`
      )
      .join("");
  }

  // Render X-Ray Lab
  function renderXrayTabs() {
    const tabsEl = document.getElementById("xrayModelTabs");
    tabsEl.innerHTML = Object.entries(D.xrayModels)
      .map(
        ([key, m]) => `
      <button class="pill-tab ${state.xrayModel === key ? "active" : ""}" data-xray-model="${key}" type="button">
        ${m.name}
      </button>`
      )
      .join("");

    tabsEl.querySelectorAll("[data-xray-model]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.xrayModel = btn.dataset.xrayModel;
        state.selectedLayerIdx = 0;
        renderXrayTabs();
        renderXrayStage();
      });
    });
  }

  function renderXrayStage() {
    const model = D.xrayModels[state.xrayModel];
    const stage = document.getElementById("xrayStage");
    stage.className = `xray-stage ${state.xrayExploded ? "exploded" : ""}`;

    stage.innerHTML = model.layers
      .map(
        (layer, idx) => `
      <div
        class="xray-layer ${state.selectedLayerIdx === idx ? "selected" : ""}"
        data-layer-idx="${idx}"
        style="background:${layer.color}; color:${layer.textColor};"
      >
        <span>${layer.title}</span>
        <small>${layer.tag}</small>
      </div>`
      )
      .join("");

    stage.querySelectorAll("[data-layer-idx]").forEach((el) => {
      el.addEventListener("click", () => {
        state.selectedLayerIdx = Number(el.dataset.layerIdx);
        renderXrayStage();
      });
    });

    const chosen = model.layers[state.selectedLayerIdx] || model.layers[0];
    document.getElementById("layerInspector").innerHTML = `
      <span class="inspector-badge">${model.name} • ${chosen.tag}</span>
      <h4>${chosen.title}</h4>
      <p>${chosen.detail}</p>
      <p style="margin-top:6px; font-size:11px; opacity:0.8;">${model.summary}</p>
    `;

    document.getElementById("xrayToggleBtn").textContent = state.xrayExploded
      ? "📦 جمع کردن لایه‌ها"
      : "✨ باز کردن لایه‌ها (X-Ray)";
  }

  // Render Foam Compression Simulator
  function renderFoamSim() {
    const el = document.getElementById("foamSimList");
    el.innerHTML = D.foamSimulators
      .map(
        (f) => `
      <div class="foam-sim-card" style="--squish:${f.squish}" data-foam-sim="${f.id}">
        <div class="foam-sim-top">
          <strong>${f.name}</strong>
          <span>${f.density}</span>
        </div>
        <div class="foam-bar-track">
          <div class="foam-sponge" style="background:${f.color};"></div>
          <span class="foam-bar-label">برای تست فشردگی کلیک کن / نگه دار 👇</span>
        </div>
        <p class="foam-sim-desc">${f.desc}</p>
      </div>`
      )
      .join("");

    el.querySelectorAll(".foam-sim-card").forEach((card) => {
      const press = () => card.classList.add("pressed");
      const release = () => card.classList.remove("pressed");
      card.addEventListener("mousedown", press);
      card.addEventListener("mouseup", release);
      card.addEventListener("mouseleave", release);
      card.addEventListener("touchstart", press, { passive: true });
      card.addEventListener("touchend", release);
      card.addEventListener("click", () => {
        card.classList.add("pressed");
        setTimeout(() => card.classList.remove("pressed"), 550);
      });
    });
  }

  function renderProofs() {
    document.getElementById("proofGrid").innerHTML = D.proofItems
      .map(
        (p) => `
      <div class="proof-card">
        <div class="proof-thumb">${p.icon}</div>
        <div class="proof-info">
          <h4>${p.title}</h4>
          <p>${p.desc}</p>
        </div>
      </div>`
      )
      .join("");
  }

  // Sleep Quiz
  function renderQuiz() {
    const box = document.getElementById("quizContainer");
    const total = D.quizQuestions.length;

    if (state.quizStep >= total) {
      const s = state.quizScores;
      let recId = "m-ultra";
      let recTitle = "تشک طبی فنری مدل الترا";
      let recReason = "ستون فقراتت به تکیه‌گاه محکم و طبی نیاز داره و ترکیب ابر ۲۸ کیلویی و فوم سرد برای کمرت ایده‌آله.";

      if (s.dual >= 3 || (s.hybrid >= s.ultra && s.hybrid >= s.memory)) {
        recId = s.dual >= 3 ? "m-custom" : "m-hybrid";
        recTitle =
          s.dual >= 3
            ? "تشک هیبریدی یا سفارشی دو-سفتی ضیا پلاس"
            : "تشک هیبریدی ۲ نفره (فنر پاکتی + مموری فوم)";
        recReason =
          "به خاطر فنرهای منفصل پاکتی (یا ساخت دو-سفتی)، تکان و وزن دو نفر کاملاً از هم جدا می‌شه و خواب عمیق‌تری داری.";
      } else if (s.memory > s.ultra && s.memory >= s.light) {
        recId = "m-memory";
        recTitle = "تشک تمام مموری فوم ۲ نفره";
        recReason =
          "برای خوابیدن به پهلو و کاهش فشار روی شانه و لگن بدون هیچ صدای فنری، مموری فوم ۶۰ کیلویی بهترین انتخابه.";
      } else if (s.light > s.ultra) {
        recId = "m-light";
        recTitle = "تشک طبی فنری مدل لایت";
        recReason = "برای وزن و نیاز فعلیت یک گزینه استاندارد، متعادل و کاملاً اقتصادیه.";
      }

      state.lastQuizRecommendation = recTitle;

      box.innerHTML = `
        <div class="quiz-result-card">
          <span class="chip-gold">کارت تحلیل خواب شخصی شما</span>
          <h3>${recTitle}</h3>
          <p>${recReason}</p>
          <small>💡 نکته: برای اطمینان ۱۰۰٪، می‌تونی لایه‌های این مدل رو توی تب «شفافیت» باز کنی و ببینی.</small>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px;">
          <button class="btn-gold" id="quizAddRecBtn" type="button">افزودن مدل پیشنهادی به پیش‌فاکتور</button>
          <button class="btn-outline" id="quizRestartBtn" type="button">🔄 انجام دوباره تست</button>
        </div>
      `;

      document.getElementById("quizAddRecBtn").addEventListener("click", () => {
        const prod = D.products.find((p) => p.id === recId) || D.products[0];
        addToCart({ id: prod.id, name: prod.name, price: prod.price, meta: "پیشنهاد تست خواب" });
      });

      document.getElementById("quizRestartBtn").addEventListener("click", () => {
        state.quizStep = 0;
        state.quizScores = { ultra: 0, hybrid: 0, memory: 0, light: 0, dual: 0 };
        renderQuiz();
      });
      return;
    }

    const qObj = D.quizQuestions[state.quizStep];
    const pct = Math.round(((state.quizStep + 1) / total) * 100);

    box.innerHTML = `
      <div class="section-head">
        <h3>🧠 تست ۳۰ ثانیه‌ای پزشک خواب</h3>
        <span class="chip-soft">سوال ${state.quizStep + 1} از ${total}</span>
      </div>
      <div class="quiz-progress"><div class="quiz-progress-bar" style="width:${pct}%"></div></div>
      <p class="quiz-question">${qObj.q}</p>
      <div class="quiz-options">
        ${qObj.options
          .map(
            (opt, idx) => `
          <button class="quiz-opt" data-opt-idx="${idx}" type="button">
            <span>${opt.label}</span>
            <span>←</span>
          </button>`
          )
          .join("")}
      </div>
    `;

    box.querySelectorAll("[data-opt-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = qObj.options[Number(btn.dataset.optIdx)];
        Object.entries(chosen.score).forEach(([k, v]) => {
          state.quizScores[k] = (state.quizScores[k] || 0) + v;
        });
        state.quizStep += 1;
        if (state.quizStep === total && !state.quizDone) {
          state.quizDone = true;
          addStars(20, "تکمیل تست تشک‌یاب");
        }
        renderQuiz();
      });
    });
  }

  // Custom Mattress Layer Builder
  function updateCustomMattress() {
    const len = Number(document.getElementById("cmLen").value);
    const width = Number(document.getElementById("cmWidth").value);
    const firm = Number(document.getElementById("cmFirm").value);
    const core = document.getElementById("cmCore").value;
    const top = document.getElementById("cmTop").value;
    const dual = document.getElementById("cmDualFirm").checked;
    const zipper = document.getElementById("cmZipper").checked;

    document.getElementById("cmLenVal").textContent = len;
    document.getElementById("cmWidthVal").textContent = width;
    const firmLabel = firm <= 4 ? "نرم و راحت" : firm <= 7 ? "متعادل طبی" : "سفت ارتوپدی";
    document.getElementById("cmFirmVal").textContent = `${firm} / 10 (${firmLabel})`;

    const areaFactor = (len * width) / (200 * 160);
    let base = 4200000;
    if (core === "pocket") base += 1400000;
    if (core === "rebond") base += 950000;
    if (top === "memory") base += 950000;
    if (top === "cold") base += 600000;
    if (dual) base += 650000;
    if (zipper) base += 150000;

    const total = Math.round((base * areaFactor) / 10000) * 10000;
    document.getElementById("cmTotalPrice").textContent = fmtToman(total);

    const coreText =
      core === "pocket" ? "فنر پاکتی منفصل" : core === "rebond" ? "هسته ریباند فشرده" : "فنر متصل تقویتی";
    const topText =
      top === "memory" ? "مموری فوم ۶۰ کیلویی" : top === "cold" ? "فوم سرد ویژه" : "ابر ۲۸ کیلویی";

    document.getElementById("customBuilderPreview").innerHTML = `
      <div class="mini-layer" style="background:#f1f5f9; color:#0f172a;">
        <span>روکش گردباف ${zipper ? "+ زیپ بازرسی شفافیت" : ""}</span>
        <small>${len}×${width} cm</small>
      </div>
      <div class="mini-layer" style="background:${top === "memory" ? "#d9be83" : "#93c5fd"}; color:#0f172a;">
        <span>لایه راحتی: ${topText}</span>
        <small>سفتی ${firm}/10</small>
      </div>
      <div class="mini-layer" style="background:#133558; color:#fff;">
        <span>هسته: ${coreText} ${dual ? "(ساخت دو-سفتی)" : ""}</span>
        <small>ارسال عکس قبل از دوخت</small>
      </div>
    `;

    return { len, width, firmLabel, coreText, topText, dual, zipper, total };
  }

  // Smart Foam Calculator + Guardrail Advisor
  function updateFoamCalc() {
    const usage = document.getElementById("foamUsage").value;
    const type = document.getElementById("foamType").value;
    const L = Math.max(10, Number(document.getElementById("foamL").value) || 0);
    const W = Math.max(10, Number(document.getElementById("foamW").value) || 0);
    const H = Math.max(1, Number(document.getElementById("foamH").value) || 0);
    const qty = Math.max(1, Number(document.getElementById("foamQty").value) || 1);

    const alertEl = document.getElementById("foamAdvisorAlert");
    let alertClass = "good";
    let alertMsg = "✅ انتخاب عالی! این نوع فوم کاملاً با کاربرد انتخابی شما هماهنگه.";

    if (usage === "sofa_seat" && type === "pu12") {
      alertClass = "warn";
      alertMsg =
        "⚠️ هشدار تخصصی: ابر ۱۲ کیلویی برای نشیمن مبل خیلی نرمه و بعد از چند ماه گود می‌افته! پیشنهاد ما برای نشیمن، «فوم سرد» یا حداقل «ابر ۲۸ کیلویی» هست.";
    } else if (usage === "mattress" && type === "pu12") {
      alertClass = "warn";
      alertMsg =
        "⚠️ توجه: ابر ۱۲ کیلویی تحمل وزن کامل بدن در تشک رو نداره؛ برای تشک طبی سراغ «ریباند»، «۲۸ کیلویی» یا «فوم سرد» برید.";
    } else if (usage === "packaging" && (type === "memory60" || type === "cold")) {
      alertClass = "warn";
      alertMsg =
        "💡 پیشنهاد به‌صرفه: برای بسته‌بندی یا عایق، نیازی به هزینه بالای مموری فوم/فوم سرد نیست؛ «فوم پلی‌اتیلن» یا «ابر ۱۲ کیلویی» براتون خیلی اقتصادی‌تره.";
    }

    alertEl.className = `foam-advisor-alert ${alertClass}`;
    alertEl.textContent = alertMsg;

    // Volume in cubic meters
    const volM3 = (L / 100) * (W / 100) * (H / 100) * qty;
    const ratePerM3 = {
      pu12: 5800000,
      pu28: 11200000,
      cold: 13800000,
      rebond: 12600000,
      memory60: 19500000,
      pe: 6400000
    };
    const densityKg = { pu12: 12, pu28: 28, cold: 35, rebond: 80, memory60: 60, pe: 22 };

    const estWeight = (volM3 * (densityKg[type] || 28)).toFixed(1);
    const price = Math.round((volM3 * (ratePerM3[type] || 10000000)) / 5000) * 5000;

    // Sheet optimization estimate (standard 200x100cm sheet)
    const piecesPerSheet = Math.max(
      1,
      Math.floor(200 / Math.max(L, W)) * Math.floor(100 / Math.min(L, W)) || 1
    );
    const sheetsNeeded = Math.ceil(qty / piecesPerSheet);

    document.getElementById("cutVisualBox").innerHTML = `
      <strong>✂️ برآورد بهینه برش و وزن:</strong><br/>
      • حجم کل سفارش: <strong>${volM3.toFixed(3)} متر مکعب</strong> (وزن تقریبی: <strong>${estWeight} کیلوگرم</strong>)<br/>
      • چیدمان پیشنهادی کارگاه: این سفارش در حدود <strong>${sheetsNeeded} ورق استاندارد (۲۰۰×۱۰۰)</strong> با حداقل پرت برش می‌خوره.
    `;

    document.getElementById("foamMetaStats").textContent = `${qty} قطعه (${L}×${W}×${H} سانت)`;
    document.getElementById("foamCalcPrice").textContent = fmtToman(price);

    return { type, L, W, H, qty, price };
  }

  // Catalog
  function renderCatalog() {
    const list = D.products.filter(
      (p) => state.catalogCat === "all" || p.category === state.catalogCat
    );
    const grid = document.getElementById("catalogGrid");

    grid.innerHTML = list
      .map(
        (p) => `
      <div class="product-card">
        <div class="prod-top">
          <div>
            <h4 class="prod-title">${p.name}</h4>
            <p class="prod-desc">${p.desc}</p>
          </div>
          <span class="prod-badge">${p.badge}</span>
        </div>
        <div class="prod-specs">
          ${p.specs.map((s) => `<span class="spec-tag">✓ ${s}</span>`).join("")}
        </div>
        <div class="prod-bottom">
          <span class="prod-price">${fmtToman(p.price)}</span>
          <button class="btn-navy btn-sm" data-add-prod="${p.id}" type="button">+ افزودن</button>
        </div>
      </div>`
      )
      .join("");

    grid.querySelectorAll("[data-add-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = D.products.find((x) => x.id === btn.dataset.addProd);
        if (prod) addToCart({ id: prod.id, name: prod.name, price: prod.price });
      });
    });
  }

  // Cart
  function addToCart(item) {
    state.cart.push(item);
    document.getElementById("cartCount").textContent = state.cart.length;
    showToast(`✅ «${item.name}» به پیش‌فاکتور اضافه شد`);
  }

  function renderCartModal() {
    const body = document.getElementById("cartItemsBody");
    if (state.cart.length === 0) {
      body.innerHTML = `<p class="muted-sm" style="text-align:center; padding:24px 0;">هنوز محصولی انتخاب نکردی. از تب محصولات یا ابزارها می‌تونی تشک یا ابر سفارشی اضافه کنی.</p>`;
      document.getElementById("cartTotalText").textContent = "۰ تومان";
      return;
    }

    let sum = 0;
    body.innerHTML = state.cart
      .map((item, idx) => {
        sum += item.price;
        return `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:9px 0; border-bottom:1px solid var(--border);">
          <div>
            <strong style="font-size:12.5px;">${item.name}</strong>
            ${item.meta ? `<div style="font-size:11px; color:var(--muted);">${item.meta}</div>` : ""}
            <div style="font-size:12px; font-weight:700; color:var(--gold); margin-top:2px;">${fmtToman(item.price)}</div>
          </div>
          <button class="btn-outline-sm" data-rm-cart="${idx}" type="button">حذف</button>
        </div>`;
      })
      .join("");

    document.getElementById("cartTotalText").textContent = fmtToman(sum);

    body.querySelectorAll("[data-rm-cart]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.cart.splice(Number(btn.dataset.rmCart), 1);
        document.getElementById("cartCount").textContent = state.cart.length;
        renderCartModal();
      });
    });
  }

  // Sleep Cycle Calculator
  function calcSleepCycles() {
    const val = document.getElementById("wakeTimeInput").value || "07:00";
    const [hh, mm] = val.split(":").map(Number);
    const wakeMins = hh * 60 + mm;
    const cycles = [
      { count: 6, label: "۹ ساعت خواب (عالی)", best: true },
      { count: 5, label: "۷.۵ ساعت خواب (ایده‌آل)", best: true },
      { count: 4, label: "۶ ساعت خواب (حداقلی)", best: false }
    ];

    document.getElementById("cycleResults").innerHTML = cycles
      .map((c) => {
        let bed = wakeMins - c.count * 90 - 15; // 15 mins to fall asleep
        while (bed < 0) bed += 1440;
        const bh = String(Math.floor(bed / 60) % 24).padStart(2, "0");
        const bm = String(bed % 60).padStart(2, "0");
        return `
        <div class="cycle-chip ${c.best ? "best" : ""}">
          <strong>${bh}:${bm}</strong>
          <small>${c.label}</small>
        </div>`;
      })
      .join("");
  }

  // Passport Lookup
  function checkPassport() {
    const code = (document.getElementById("passportCodeInput").value || "").trim().toUpperCase();
    const p = D.passports[code];
    const el = document.getElementById("passportResult");
    if (!p) {
      el.innerHTML = `کد <strong>${code || "—"}</strong> پیدا نشد. برای دیدن نمونه واقعی کد <code>ZP-1405-88</code> رو امتحان کن.`;
      return;
    }
    el.innerHTML = `
      <strong>🛏️ ${p.model}</strong><br/>
      <small>تاریخ تولید: ${p.date} • ${p.warranty}</small>
      <ul style="margin:6px 0; padding-right:18px;">
        ${p.layers.map((l) => `<li>${l}</li>`).join("")}
      </ul>
      <div style="color:var(--success); font-weight:600;">${p.qcNote}</div>
      <div style="margin-top:5px;">🔄 <strong>یادآور بعدی ربات:</strong> ${p.nextRotate}</div>
    `;
  }

  // Stories
  function renderStories() {
    document.getElementById("storyList").innerHTML = D.stories
      .map(
        (s) => `
      <div class="story-item" data-story-id="${s.id}">
        <div>
          <strong>${s.title}</strong>
          <small>${s.summary}</small>
        </div>
        <span class="chip-soft">${state.readStories.has(s.id) ? "خوانده شد ✓" : "+۵ ⭐"}</span>
      </div>`
      )
      .join("");

    document.querySelectorAll("[data-story-id]").forEach((el) => {
      el.addEventListener("click", () => {
        const story = D.stories.find((x) => x.id === el.dataset.storyId);
        if (!story) return;
        document.getElementById("storyModalTitle").textContent = story.title;
        document.getElementById("storyModalBody").innerHTML = `
          <span class="chip-soft">${story.time}</span>
          <p style="font-size:13px; line-height:1.9; margin-top:10px;">${story.body}</p>
        `;
        openModal("storyModal");
        if (!state.readStories.has(story.id)) {
          state.readStories.add(story.id);
          addStars(5, "مطالعه نکته خواب");
          renderStories();
        }
      });
    });
  }

  // Bot Simulator Messages
  function renderBotSim(flow = "welcome") {
    const chat = document.getElementById("tgChatSim");
    const flows = {
      welcome: `
        <div class="tg-msg">
          سلام به <strong>استودیو خواب ضیا پلاس</strong> خوش اومدی 🌙<br/>
          اینجا نه تبلیغ الکی می‌بینی، نه مجبوری چشم‌بسته تشک بخری!<br/>
          قبل از خرید می‌تونی توی مینی‌اپ لایه‌های هر تشک رو باز کنی، نرمی ابرها رو بسنجی یا با صدای باران راحت بخوابی:
          <div class="tg-inline-btns">
            <div class="tg-inline-btn">✨ ورود به استودیو خواب (مینی‌اپ)</div>
            <div class="tg-inline-btn">🧠 تست ۳۰ ثانیه‌ای: کدوم تشک مال منه؟</div>
            <div class="tg-inline-btn">📐 محاسبه‌گر ابر و فوم سفارشی</div>
          </div>
        </div>`,
      production: `
        <div class="tg-msg">
          📸 <strong>گزارش شفافیت سفارش #ZP-1405-91</strong><br/>
          تشک سفارشی شما الان روی میز دوخت کارگاهه! طبق تعهد ضیا پلاس، این تصویر لایه‌های داخلی قبل از دوخت نهایی رویه است:<br/>
          ✓ لایه مموری فوم ۶۰ کیلویی<br/>
          ✓ فوم سرد ارتجاعی<br/>
          ✓ فنر پاکتی منفصل<br/>
          کد پاسپورت دیجیتال شما در مینی‌اپ ثبت شد ✅
        </div>`,
      care: `
        <div class="tg-msg">
          🔄 <strong>یادآور دوستانه مراقبت از تشک</strong><br/>
          ۶ ماه از خرید «تشک الترا» شما گذشت! برای اینکه فوم‌ها همیشه یکنواخت بمونن و عمر تشکت به ۱۰ سال برسه، امروز تشک رو ۱۸۰ درجه (سر و ته) بچرخون.<br/>
          <small>💡 اگر سوالی داری مستقیم با کارشناس صحبت کن: 09152000322</small>
        </div>`
    };
    chat.innerHTML = flows[flow] || flows.welcome;
  }

  function openModal(id) {
    document.getElementById(id).classList.add("open");
  }
  function closeModal(id) {
    document.getElementById(id).classList.remove("open");
  }

  // Audio Controls Wiring
  function initAudioUI() {
    const audio = window.sleepAudio;
    const statusChip = document.getElementById("audioStatusChip");
    const countdownEl = document.getElementById("timerCountdown");

    audio.onTimerTick = (secs) => {
      if (!audio.currentType) {
        countdownEl.textContent = "";
        return;
      }
      if (secs <= 0) {
        countdownEl.textContent = "پخش مداوم فعال است";
      } else {
        const m = String(Math.floor(secs / 60)).padStart(2, "0");
        const s = String(secs % 60).padStart(2, "0");
        countdownEl.textContent = `⏳ قطع خودکار تا ${m}:${s}`;
      }
    };

    audio.onStop = () => {
      document.querySelectorAll(".sound-card").forEach((c) => c.classList.remove("playing"));
      statusChip.textContent = "متوقف شد";
      countdownEl.textContent = "";
    };

    document.querySelectorAll(".sound-card").forEach((card) => {
      card.addEventListener("click", () => {
        const type = card.dataset.sound;
        if (audio.currentType === type) {
          audio.stop();
          return;
        }
        document.querySelectorAll(".sound-card").forEach((c) => c.classList.remove("playing"));
        card.classList.add("playing");
        audio.play(type, state.selectedSoundMins);
        statusChip.textContent = "در حال پخش 🎵";
        showToast("🎧 صدای آرامش‌بخش روشن شد — شب خوش");
      });
    });

    document.getElementById("soundVolume").addEventListener("input", (e) => {
      audio.setVolume(Number(e.target.value));
    });

    document.querySelectorAll(".timer-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".timer-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.selectedSoundMins = Number(btn.dataset.mins);
        if (audio.currentType) audio.setTimer(state.selectedSoundMins);
      });
    });

    document.getElementById("stopAudioBtn").addEventListener("click", () => audio.stop());
  }

  // Main Event Binding
  function bindEvents() {
    // Bottom nav
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Cross-links
    document.querySelectorAll("[data-goto-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.gotoTab, btn.dataset.tool || null));
    });

    // Tools segmented control
    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchToolView(btn.dataset.toolView));
    });

    // Theme toggle
    document.getElementById("themeToggleBtn").addEventListener("click", () => {
      const isNight = document.body.classList.toggle("theme-night");
      document.body.classList.toggle("theme-day", !isNight);
      document.getElementById("themeToggleBtn").textContent = isNight ? "☀️" : "🌙";
      showToast(isNight ? "🌙 حالت شب آرامش‌بخش فعال شد" : "☀️ حالت روز فعال شد");
    });

    // Desktop frame toggle
    document.getElementById("toggleFrameBtn").addEventListener("click", (e) => {
      const expanded = document.getElementById("tgShell").classList.toggle("expanded");
      e.target.textContent = expanded ? "📱 نمای موبایل" : "🖥️ تمام‌صفحه";
    });

    // X-Ray toggle
    document.getElementById("xrayToggleBtn").addEventListener("click", () => {
      state.xrayExploded = !state.xrayExploded;
      renderXrayStage();
    });

    // Sample Box from Home
    document.getElementById("orderSampleFromHome").addEventListener("click", () => {
      addToCart({
        id: "sample-box",
        name: "باکس نمونه لمس ابر و پارچه (۶ تکه)",
        price: 290000,
        meta: "مبلغ باکس به عنوان تخفیف از اولین خرید کسر می‌شه"
      });
    });

    // Custom Mattress inputs
    ["cmLen", "cmWidth", "cmFirm", "cmCore", "cmTop", "cmDualFirm", "cmZipper"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateCustomMattress);
      document.getElementById(id).addEventListener("change", updateCustomMattress);
    });

    document.getElementById("addCustomMattressBtn").addEventListener("click", () => {
      const m = updateCustomMattress();
      addToCart({
        id: "custom-m-" + Date.now(),
        name: `تشک سفارشی ${m.len}×${m.width} (${m.coreText})`,
        price: m.total,
        meta: `${m.topText} • سفتی ${m.firmLabel}${m.dual ? " • دو-سفتی" : ""}`
      });
    });

    // Foam Calculator inputs
    ["foamUsage", "foamType", "foamL", "foamW", "foamH", "foamQty"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateFoamCalc);
      document.getElementById(id).addEventListener("change", updateFoamCalc);
    });

    document.getElementById("addCustomFoamBtn").addEventListener("click", () => {
      const f = updateFoamCalc();
      const typeNames = {
        cold: "فوم سرد",
        pu28: "ابر ۲۸ کیلویی",
        rebond: "ابر ریباند",
        memory60: "مموری فوم ۶۰ کیلویی",
        pu12: "ابر ۱۲ کیلویی",
        pe: "فوم پلی‌اتیلن"
      };
      addToCart({
        id: "custom-f-" + Date.now(),
        name: `${typeNames[f.type]} برش سفارشی (${f.qty} عدد)`,
        price: f.price,
        meta: `ابعاد هر قطعه: ${f.L}×${f.W}×${f.H} سانتی‌متر`
      });
    });

    // Catalog categories
    document.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-cat]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.catalogCat = btn.dataset.cat;
        renderCatalog();
      });
    });

    // Compare Modal
    document.getElementById("openCompareModalBtn").addEventListener("click", () => {
      document.getElementById("compareBody").innerHTML = `
        <div class="feed-item" style="margin-bottom:10px;">
          <strong>🔵 تشک طبی فنری الترا — اگر کمردرد داری یا تشک سفت‌تر می‌خوای</strong>
          <p>اسکلت تقویت‌شده + ابر ۲۸ کیلویی + فوم سرد. برای وزن‌های متوسط تا بالا و خوابیدن به پشت عالیه.</p>
        </div>
        <div class="feed-item" style="margin-bottom:10px;">
          <strong>🟡 تشک هیبریدی ۲ نفره — اگر ۲ نفرید و خواب حساسی دارید</strong>
          <p>فنر پاکتی مستقل + مموری فوم ۶۰ کیلویی. تکون خوردن نفر اول اصلاً به نفر دوم منتقل نمی‌شه و شانه و لگن راحت‌تره.</p>
        </div>
        <div class="feed-item">
          <strong>⚪ هنوز مطمئن نیستی؟</strong>
          <p>تست ۳۰ ثانیه‌ای تشک‌یاب رو بزن تا دقیق بر اساس وزن و وضعیت خواب خودت پیشنهاد بده.</p>
        </div>
      `;
      openModal("compareModal");
    });

    // Cart Modal
    document.getElementById("cartOpenBtn").addEventListener("click", () => {
      renderCartModal();
      openModal("cartModal");
    });

    document.getElementById("sendOrderToBotBtn").addEventListener("click", async () => {
      if (state.cart.length === 0) {
        showToast("اول یک محصول یا برش سفارشی اضافه کن");
        return;
      }
      const total = state.cart.reduce((acc, i) => acc + (Number(i.price) || 0), 0);
      const summaryLines = state.cart.map(
        (i, idx) => `${idx + 1}. ${i.name} — ${fmtToman(i.price)}${i.meta ? ` (${i.meta})` : ""}`
      );
      if (state.lastQuizRecommendation) {
        summaryLines.push(`\n🧠 پیشنهاد تست خواب: ${state.lastQuizRecommendation}`);
      }
      summaryLines.push(`\n💰 جمع کل: ${fmtToman(total)}`);
      const summaryText = `🧾 پیش‌فاکتور استودیو خواب ضیا پلاس:\n\n${summaryLines.join("\n")}`;

      const payload = {
        type: "ziyaplus_proforma",
        items: state.cart,
        quizRecommendation: state.lastQuizRecommendation,
        stars: state.stars,
        initData: tg ? tg.initData : "",
        user: tg && tg.initDataUnsafe ? tg.initDataUnsafe.user : null
      };

      // 1) Try same-origin bot API (/api/proforma) if bot server is hosting the Mini App
      let sentViaApi = false;
      try {
        const res = await fetch("/api/proforma", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (res.ok) sentViaApi = true;
      } catch (_) {}

      // 2) Also try Telegram WebApp.sendData (works when opened via ReplyKeyboardButton)
      if (!sentViaApi && tg && tg.sendData) {
        try {
          tg.sendData(JSON.stringify(payload));
        } catch (_) {}
      }

      // 3) Copy summary to clipboard as universal fallback
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(summaryText);
        }
      } catch (_) {}

      closeModal("cartModal");
      showToast(
        sentViaApi
          ? "✅ پیش‌فاکتور مستقیم داخل چت ربات تلگرام ارسال شد!"
          : "📨 پیش‌فاکتور آماده و کپی شد! (قابل ارسال به ربات/کارشناس)"
      );
    });

    // Sleep cycle & Passport
    document.getElementById("calcSleepCycleBtn").addEventListener("click", calcSleepCycles);
    document.getElementById("checkPassportBtn").addEventListener("click", checkPassport);

    // Club & Consult
    document.getElementById("starsBadgeBtn").addEventListener("click", () => switchTab("sleep"));
    document.getElementById("consultExpertBtn").addEventListener("click", () => {
      showToast(`📞 خلاصه تست و انتخاب‌هات برای مشاوره آماده ارسال به ${D.supportPhone} شد!`);
    });
    document.getElementById("inviteFriendBtn").addEventListener("click", () => {
      addStars(50, "کپی لینک دعوت دوست");
    });

    // Bot Simulator Modal
    document.getElementById("openBotSimBtn").addEventListener("click", () => {
      renderBotSim("welcome");
      openModal("botSimModal");
    });
    document.querySelectorAll("[data-sim-flow]").forEach((btn) => {
      btn.addEventListener("click", () => renderBotSim(btn.dataset.simFlow));
    });

    // Close modals
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      bd.addEventListener("click", (e) => {
        if (e.target === bd) bd.classList.remove("open");
      });
    });
  }

  // Boot
  initTelegram();
  renderTrustFeed();
  renderXrayTabs();
  renderXrayStage();
  renderFoamSim();
  renderProofs();
  renderQuiz();
  updateCustomMattress();
  updateFoamCalc();
  renderCatalog();
  calcSleepCycles();
  checkPassport();
  renderStories();
  initAudioUI();
  bindEvents();

  // Support deep links from Telegram bot inline buttons (e.g. #tools-quiz, #tools-foam)
  const hash = (window.location.hash || "").replace("#", "");
  if (hash.startsWith("tools-")) {
    switchTab("tools", hash.replace("tools-", ""));
  } else if (["home", "lab", "tools", "catalog", "sleep"].includes(hash)) {
    switchTab(hash);
  }
})();
