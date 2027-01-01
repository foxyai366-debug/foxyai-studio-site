(function () {
  const API = "https://foxy-demos.foxyai366.workers.dev";
  const SITE_KEY = "0x4AAAAAAHM2QUOMRA_-DiAh";
  const CALL_MS = 3 * 60 * 1000;
  const APPROVED_DEMOS = ["plumbing", "hvac"];
  const DEMOS = {
    plumbing: {
      label: "Plumbing",
      business: "Rivet & Thistle Plumbing",
      ask: "Ask about hours, price, or an emergency."
    },
    hvac: {
      label: "HVAC",
      business: "Thimblewick Heating & Air",
      ask: "Ask about hours, price, or an emergency."
    }
  };

  const grid = document.getElementById("demo-grid");
  const turnstileBox = document.getElementById("turnstile-box");

  let client = null;
  let activeSlug = null;
  let timerId = null;
  let endsAt = 0;
  let widgetId = null;
  let pendingSlug = null;
  let callConnected = false;

  function cardFor(slug) {
    return slug ? document.getElementById(slug) : null;
  }

  function setStatus(slug, text) {
    const card = cardFor(slug);
    if (!card) return;
    const statusEl = card.querySelector(".call-status");
    const live = card.querySelector(".call-live");
    if (live) live.hidden = false;
    if (statusEl) statusEl.textContent = text;
  }

  function formatLeft(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = String(total % 60).padStart(2, "0");
    return minutes + ":" + seconds + " left";
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    grid.querySelectorAll(".call-timer").forEach(function (timerEl) {
      timerEl.hidden = true;
    });
  }

  function startTimer(slug) {
    const card = cardFor(slug);
    const timerEl = card && card.querySelector(".call-timer");
    endsAt = Date.now() + CALL_MS;
    if (timerEl) {
      timerEl.hidden = false;
      timerEl.textContent = formatLeft(CALL_MS);
    }
    timerId = setInterval(function () {
      const left = endsAt - Date.now();
      if (timerEl) timerEl.textContent = formatLeft(left);
      if (left <= 0) endCall("The 3-minute demo cap ended the call.");
    }, 250);
  }

  function setButtonsDisabled(disabled) {
    grid.querySelectorAll("button[data-agent]").forEach(function (button) {
      button.disabled = disabled;
    });
  }

  function hidePostCallPanels() {
    grid.querySelectorAll(".post-call").forEach(function (panel) {
      panel.hidden = true;
      const fail = panel.querySelector(".fail-note");
      if (fail) fail.hidden = true;
    });
  }

  function showPostCall(slug, failed) {
    hidePostCallPanels();
    const card = cardFor(slug);
    if (!card) return;
    const live = card.querySelector(".call-live");
    const panel = card.querySelector(".post-call");
    const fail = panel && panel.querySelector(".fail-note");
    if (live) live.hidden = true;
    if (fail) fail.hidden = !failed;
    if (panel) panel.hidden = false;
  }

  function approvedFromWorker(agents) {
    const offered = new Set(Array.isArray(agents) ? agents : []);
    return APPROVED_DEMOS.filter(function (slug) {
      return offered.has(slug) && DEMOS[slug];
    });
  }

  function bindCard(card) {
    if (!card || card.dataset.bound === "1") return;
    const slug = card.id;
    const button = card.querySelector("button[data-agent]");
    const endBtn = card.querySelector(".call-live .button");
    if (button) {
      button.addEventListener("click", function () {
        beginCall(slug);
      });
    }
    if (endBtn) {
      endBtn.addEventListener("click", function () {
        endCall("Call ended.");
      });
    }
    card.dataset.bound = "1";
  }

  function currentSlugs() {
    return Array.prototype.map.call(grid.querySelectorAll("article.card"), function (card) {
      return card.id;
    });
  }

  function renderTiles(slugs) {
    const approved = slugs.filter(function (slug) {
      return APPROVED_DEMOS.indexOf(slug) !== -1 && DEMOS[slug];
    });
    if (currentSlugs().join() === approved.join() && approved.length) {
      grid.querySelectorAll("article.card").forEach(bindCard);
      return;
    }
    grid.replaceChildren();
    approved.forEach(function (slug) {
      const demo = DEMOS[slug];
      const card = document.createElement("article");
      card.className = "card";
      card.id = slug;
      const label = document.createElement("p");
      label.className = "num";
      label.textContent = demo.label;
      const name = document.createElement("h2");
      name.textContent = demo.business;
      const ask = document.createElement("p");
      ask.className = "ask";
      ask.textContent = demo.ask;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button";
      button.dataset.agent = slug;
      button.textContent = "Try it";
      const live = document.createElement("div");
      live.className = "call-live";
      live.hidden = true;
      const statusEl = document.createElement("p");
      statusEl.className = "call-status";
      statusEl.setAttribute("role", "status");
      const timerEl = document.createElement("p");
      timerEl.className = "call-timer";
      timerEl.hidden = true;
      timerEl.textContent = "3:00 left";
      const endBtn = document.createElement("button");
      endBtn.type = "button";
      endBtn.className = "button";
      endBtn.hidden = true;
      endBtn.textContent = "End call";
      live.append(statusEl, timerEl, endBtn);
      const post = document.createElement("div");
      post.className = "post-call";
      post.hidden = true;
      const fail = document.createElement("p");
      fail.className = "fail-note";
      fail.hidden = true;
      fail.textContent = "Call didn't connect? Try again.";
      const pilot = document.createElement("a");
      pilot.className = "button";
      pilot.href = "https://square.link/u/195npmyQ";
      pilot.target = "_blank";
      pilot.rel = "noopener noreferrer";
      pilot.textContent = "Start my $249 pilot";
      const refund = document.createElement("p");
      refund.className = "refund";
      refund.textContent = "Full refund if you ask within the first 7 days after go-live.";
      const more = document.createElement("a");
      more.className = "text-link";
      more.href = "/receptionist/";
      more.textContent = "See how the receptionist works";
      post.append(fail, pilot, refund, more);
      card.append(label, name, ask, button, live, post);
      grid.append(card);
      bindCard(card);
    });
  }

  async function loadAgents() {
    try {
      const response = await fetch(API + "/api/demo-agents");
      if (!response.ok) throw new Error("agents unavailable");
      const data = await response.json();
      const slugs = approvedFromWorker(data.agents);
      renderTiles(slugs.length ? slugs : APPROVED_DEMOS);
    } catch (error) {
      renderTiles(APPROVED_DEMOS);
    }
  }

  function ensureClient() {
    if (client) return client;
    if (!window.eventemitter3 && window.EventEmitter3) {
      window.eventemitter3 = window.EventEmitter3;
    }
    const sdk = window.retellClientJsSdk;
    if (!sdk || !sdk.RetellWebClient) {
      throw new Error("The call library did not load.");
    }
    client = new sdk.RetellWebClient();
    client.on("call_started", function () {
      callConnected = true;
      setStatus(activeSlug, "Call connected. Speak with Maren.");
      const card = cardFor(activeSlug);
      const endBtn = card && card.querySelector(".call-live .button");
      if (endBtn) endBtn.hidden = false;
      startTimer(activeSlug);
    });
    client.on("call_ended", function () {
      finishCall("Call ended.");
    });
    client.on("hangup", function () {
      finishCall("Call ended.");
    });
    client.on("error", function (error) {
      const message = typeof error === "string" ? error : (error && error.message) || "The call could not continue.";
      finishCall(message);
    });
    return client;
  }

  function micDenied(error) {
    const name = error && error.name;
    const message = String((error && error.message) || error || "");
    return name === "NotAllowedError" || name === "PermissionDeniedError" || /permission|denied|microphone/i.test(message);
  }

  function messageForResponse(status, body) {
    const text = body && typeof body.message === "string" ? body.message : "";
    if (status === 429) {
      return "Demo call cap reached. " + (text || "Try again tomorrow, or email hello@foxyai.studio.");
    }
    if (status === 503) {
      return text || "Our demo line is busy right now. Try again tomorrow, or email hello@foxyai.studio.";
    }
    if (status === 403) {
      return text || "Verification failed. Refresh the page and try again.";
    }
    return text || "Unable to start the demo.";
  }

  function resetTurnstile() {
    if (window.turnstile && widgetId !== null) {
      window.turnstile.reset(widgetId);
    }
  }

  function renderTurnstile() {
    if (!window.turnstile || widgetId !== null) return;
    widgetId = window.turnstile.render(turnstileBox, {
      sitekey: SITE_KEY,
      callback: function (token) {
        if (pendingSlug) {
          const slug = pendingSlug;
          pendingSlug = null;
          startWithToken(slug, token);
        }
      },
      "error-callback": function () {
        const slug = activeSlug || pendingSlug;
        if (!slug) return;
        pendingSlug = null;
        setButtonsDisabled(false);
        setStatus(slug, "Verification failed. Refresh the page and try again.");
      },
      "expired-callback": function () {
        const slug = activeSlug || pendingSlug;
        if (slug) setStatus(slug, "Verification expired. Start the demo call again.");
      }
    });
  }

  function beginCall(slug) {
    if (activeSlug) return;
    hidePostCallPanels();
    pendingSlug = slug;
    callConnected = false;
    setButtonsDisabled(true);
    setStatus(slug, "Complete the verification check to start the call.");
    renderTurnstile();
    if (window.turnstile && widgetId !== null) {
      const existing = window.turnstile.getResponse(widgetId);
      if (existing) {
        pendingSlug = null;
        startWithToken(slug, existing);
      }
    }
  }

  async function startWithToken(slug, token) {
    activeSlug = slug;
    setStatus(slug, "Starting the demo call…");
    try {
      const response = await fetch(API + "/api/web-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agent: slug, turnstileToken: token })
      });
      let body = null;
      try {
        body = await response.json();
      } catch (error) {
        body = null;
      }
      if (!response.ok || !body || !body.access_token || !body.call_id) {
        throw Object.assign(new Error(messageForResponse(response.status, body)), { handled: true });
      }
      const retell = ensureClient();
      await retell.startCall({
        accessToken: body.access_token,
        callId: body.call_id,
        transport: body.transport,
        iceServers: body.ice_servers
      });
      if (typeof retell.startAudioPlayback === "function") {
        await retell.startAudioPlayback();
      }
    } catch (error) {
      resetTurnstile();
      if (micDenied(error)) {
        finishCall("Microphone access was denied. Allow the microphone and try again.");
        return;
      }
      finishCall(error && error.message ? error.message : "Unable to start the demo.");
    }
  }

  function finishCall(message) {
    const slug = activeSlug || pendingSlug;
    const failed = !callConnected;
    stopTimer();
    activeSlug = null;
    pendingSlug = null;
    setButtonsDisabled(false);
    if (slug) {
      setStatus(slug, message);
      showPostCall(slug, failed);
    }
    resetTurnstile();
    callConnected = false;
  }

  function endCall(message) {
    if (client) {
      try { client.stopCall(); } catch (error) {}
    }
    finishCall(message || "Call ended.");
  }

  window.addEventListener("load", function () {
    renderTurnstile();
  });

  window.__foxyDemoTest = {
    approved: APPROVED_DEMOS.slice(),
    simulateEnd: function (slug) {
      hidePostCallPanels();
      activeSlug = slug;
      pendingSlug = null;
      callConnected = true;
      finishCall("Call ended.");
    },
    simulateFail: function (slug) {
      hidePostCallPanels();
      activeSlug = slug;
      pendingSlug = null;
      callConnected = false;
      finishCall("Unable to start the demo.");
    },
    simulateHangup: function (slug) {
      hidePostCallPanels();
      activeSlug = slug;
      pendingSlug = null;
      callConnected = true;
      endCall("Call ended.");
    }
  };

  renderTiles(APPROVED_DEMOS);
  loadAgents();
})();
