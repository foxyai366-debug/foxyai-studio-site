(function () {
  const API = "https://foxy-demos.foxyai366.workers.dev";
  const SITE_KEY = "0x4AAAAAAHM2QUOMRA_-DiAh";
  const CALL_MS = 3 * 60 * 1000;
  const FALLBACK = ["plumbing", "hvac", "lawn-care", "roofing", "electrical"];
  const ALLOWED = new Set(FALLBACK);
  const DEMOS = {
    plumbing: {
      label: "Plumbing",
      business: "Rivet & Thistle Plumbing",
      ask: "Ask about hours, a sample drain-visit price, or what happens in an emergency."
    },
    hvac: {
      label: "HVAC",
      business: "Thimblewick Heating & Air",
      ask: "Ask about hours, a sample system-check price, or what happens in an emergency."
    },
    "lawn-care": {
      label: "Lawn care",
      business: "Cloverbin Yard Care",
      ask: "Ask about hours, a sample mow price, or what happens in an emergency."
    },
    roofing: {
      label: "Roofing",
      business: "Gablefinch Roofing",
      ask: "Ask about hours, a sample repair-visit price, or what happens in an emergency."
    },
    electrical: {
      label: "Electrical",
      business: "Coppernest Electric",
      ask: "Ask about hours, a sample service-call price, or what happens in an emergency."
    }
  };

  const grid = document.getElementById("demo-grid");
  const statusEl = document.getElementById("call-status");
  const timerEl = document.getElementById("call-timer");
  const endBtn = document.getElementById("end-call");
  const panel = document.getElementById("call-panel");
  const turnstileBox = document.getElementById("turnstile-box");

  let client = null;
  let activeSlug = null;
  let timerId = null;
  let endsAt = 0;
  let widgetId = null;
  let pendingSlug = null;

  function setStatus(text) {
    panel.hidden = false;
    statusEl.textContent = text;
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
    timerEl.hidden = true;
  }

  function startTimer() {
    endsAt = Date.now() + CALL_MS;
    timerEl.hidden = false;
    timerEl.textContent = formatLeft(CALL_MS);
    timerId = setInterval(function () {
      const left = endsAt - Date.now();
      timerEl.textContent = formatLeft(left);
      if (left <= 0) endCall("The 3-minute demo cap ended the call.");
    }, 250);
  }

  function setButtonsDisabled(disabled) {
    grid.querySelectorAll("button[data-agent]").forEach(function (button) {
      button.disabled = disabled;
    });
  }

  function renderTiles(slugs) {
    grid.replaceChildren();
    slugs.forEach(function (slug) {
      const demo = DEMOS[slug];
      if (!demo) return;
      const card = document.createElement("article");
      card.className = "card";
      card.id = slug;
      const label = document.createElement("p");
      label.className = "num";
      label.textContent = demo.label;
      const name = document.createElement("h3");
      name.textContent = demo.business;
      const ask = document.createElement("p");
      ask.className = "ask";
      ask.textContent = demo.ask;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button";
      button.dataset.agent = slug;
      button.textContent = "Start demo call";
      button.addEventListener("click", function () {
        beginCall(slug);
      });
      card.append(label, name, ask, button);
      grid.append(card);
    });
  }

  async function loadAgents() {
    try {
      const response = await fetch(API + "/api/demo-agents");
      if (!response.ok) throw new Error("agents unavailable");
      const data = await response.json();
      const slugs = Array.isArray(data.agents)
        ? data.agents.filter(function (slug) { return ALLOWED.has(slug); })
        : [];
      renderTiles(slugs.length ? slugs : FALLBACK);
    } catch (error) {
      renderTiles(FALLBACK);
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
      setStatus("Call connected. Speak with Maren.");
      endBtn.hidden = false;
      startTimer();
    });
    client.on("call_ended", function () {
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
        if (!pendingSlug && !activeSlug) return;
        pendingSlug = null;
        setButtonsDisabled(false);
        setStatus("Verification failed. Refresh the page and try again.");
      },
      "expired-callback": function () {
        setStatus("Verification expired. Start the demo call again.");
      }
    });
  }

  function beginCall(slug) {
    if (activeSlug) return;
    pendingSlug = slug;
    setButtonsDisabled(true);
    setStatus("Complete the verification check to start the call.");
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
    setStatus("Starting the demo call…");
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
    stopTimer();
    activeSlug = null;
    pendingSlug = null;
    endBtn.hidden = true;
    setButtonsDisabled(false);
    setStatus(message);
    resetTurnstile();
  }

  function endCall(message) {
    if (client) {
      try { client.stopCall(); } catch (error) {}
    }
    finishCall(message || "Call ended.");
  }

  endBtn.addEventListener("click", function () {
    endCall("Call ended.");
  });

  window.addEventListener("load", function () {
    renderTurnstile();
  });

  renderTiles(FALLBACK);
  loadAgents();
})();
