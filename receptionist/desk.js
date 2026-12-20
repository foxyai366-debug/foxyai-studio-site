(() => {
  "use strict";

  // The two reasons share the permission steps but keep their own team notes.
  const reasons = {
    pickup: {
      question: "We closed at six. Only the repair team can confirm your order is ready. May I leave a note asking them to check?",
      note: "Sample note for the repair team — Check whether the order is ready. Pickup unconfirmed."
    },
    person: {
      question: "I can’t connect you tonight. Staff return at nine tomorrow morning. May I leave a note that you asked for a person?",
      note: "Sample note for the front desk — Caller asked for a person. No transfer completed."
    }
  };

  const steps = {
    start: {
      line: "I’m Maren, the shop’s AI receptionist. How can I help?",
      options: [
        ["Can I pick up my order tonight?", "pickup"],
        ["When do you open?", "hours"],
        ["I’d like to speak to someone.", "person"]
      ]
    },
    hours: {
      line: "We open at nine tomorrow morning. You’re welcome to call then.",
      outcome: "Hours answered. No message or callback needed.",
      options: [["Can I ask about a pickup?", "pickup"], ["May I speak to someone?", "person"]]
    },
    decline: {
      line: "Of course. I won’t take a message. You can reach the team from nine tomorrow morning.",
      outcome: "No note. No callback."
    },
    failed: {
      line: "I can’t confirm the team received the note. Please call the shop directly after nine tomorrow morning.",
      outcome: "Delivery unconfirmed. No callback promised."
    }
  };

  for (const [key, reason] of Object.entries(reasons)) {
    steps[key] = {
      line: reason.question,
      options: [["Yes, leave a note.", key + "-permission"], ["No, thanks.", "decline"]]
    };
    if (key === "pickup") steps[key].options.push(["Can I speak to someone instead?", "person"]);

    steps[key + "-permission"] = {
      line: "May someone from the shop call you back about this?",
      options: [
        ["Yes, tomorrow morning if possible.", key + "-callback"],
        ["No, just the note.", key + "-only"],
        ["Actually, skip the note too.", "decline"]
      ]
    };
    const failure = [["What if the note doesn’t reach the team?", "failed"]];
    steps[key + "-callback"] = {
      line: "I’ll include your preference. The team still needs to confirm a time.",
      outcome: reason.note + " Human callback requested for tomorrow morning. Time unconfirmed.",
      options: failure
    };
    steps[key + "-only"] = {
      line: "Just the note, then. I won’t request a call.",
      outcome: reason.note + " Caller declined a callback.",
      options: failure
    };
  }

  const get = id => document.getElementById(id);
  const panel = get("conversation");
  if (!panel) return; // A separate widget may replace the whole host.
  const history = [];

  function render() {
    const last = history[history.length - 1];
    const step = steps[last ? last.target : "start"];
    const speaker = last?.target === "failed" ? "Test" : "You";
    get("caller").textContent = last ? speaker + " · “" + last.label + "”" : "";
    get("caller").hidden = !last;
    get("reply").textContent = "“" + step.line + "”";
    get("note").textContent = step.outcome || "";
    get("note").hidden = !step.outcome;
    get("controls").hidden = !last;

    const buttons = (step.options || []).map(([label, target]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => {
        history.push({label, target});
        render();
      });
      return button;
    });
    get("options").replaceChildren(...buttons);
    get("options").hidden = buttons.length === 0;
    if (!panel.hidden) get("turn").focus();
  }

  get("back").addEventListener("click", () => {
    history.pop();
    render();
  });
  get("reset").addEventListener("click", () => {
    history.length = 0;
    render();
  });
  render();
  get("example").hidden = true;
  panel.hidden = false;
})();
