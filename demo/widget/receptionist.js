"use strict";

(() => {
  const tag = "foxy-receptionist";
  if (customElements.get(tag)) return;
  const base = document.currentScript.src;
  const asset = name => new URL(name, base).href;
  const screens = buildDialogue();

  // Reply labels and destinations form a closed set. No free text, URL
  // parameters or host data enter the conversation or the draft.
  function buildDialogue() {
    const screens = {};
    const restricted = "Special Offer / Custom Inquiry Only";
    function screen(id, message, replies = [], note) {
      if (Object.hasOwn(screens, id)) throw new Error("Duplicate screen " + id);
      screens[id] = {message, replies, note};
    }

    screen("start", "Hi, I’m Maren, Foxy AI’s reception assistant. How can I help you today?", [
      ["Try a sample call", "calls", "headset"],
      ["Change a meeting time", "move", "calendar"],
      ["Leave a message", "route", "pencil"],
      ["Ask a question", "faq", "chat"]
    ]);
    screen("calls", "You’re the caller. Choose an opening line and I’ll play the receptionist for that business.", [
      ["Web studio · Can we do Friday?", "friday"],
      ["Vacation rental · Can I check in early?", "rental"],
      ["Edit studio · Is the editor available?", "transfer"]
    ]);
    screen("friday", "Thanks for calling the web studio. Is Friday when you’d like a call back, or when you need the site to go live?", [
      ["Call me Friday afternoon.", "callback"],
      ["I need the site live Friday.", "launch"],
      ["Actually, I meant next week.", "nextWeek"]
    ]);
    screen("launch", "Only the producer can confirm a launch date. Should I draft a note asking them to check Friday availability?", [
      ["Yes, it’s a launch request.", "deadline.follow"],
      ["I meant a Friday afternoon call.", "callback"],
      ["No note, thanks.", "decline"]
    ]);
    screen("nextWeek", "Thanks for the correction. Which part should happen next week?", [
      ["The launch, if possible.", "later.permission"],
      ["Just a call on Monday morning.", "monday.permission"]
    ]);
    screen("callback", "Got it. Friday afternoon is for a call, with no launch date requested. May I draft a note for the producer?", [
      ["Yes, draft the note.", "fridayCall.follow"],
      ["Make that Monday morning.", "monday.permission"],
      ["No, leave it there.", "decline"]
    ]);
    screen("rental", "For this sample property, check-in starts at 4 pm. The host has to confirm an earlier arrival. What time did you have in mind?", [
      ["Around noon.", "noon.permission"],
      ["Around 2 pm.", "two.permission"],
      ["Just checking the policy.", "policy"]
    ]);
    screen("policy", "Of course. The usual check-in time stays at 4 pm. No change requested and no note drafted.");
    screen("transfer", "In this example the editor didn’t pick up. I can draft a message for the backup desk. What did you need?", [
      ["An update on a video edit.", "editStatus.permission"],
      ["I’ll try again later.", "decline"]
    ]);
    screen("human", "You’re asking for a person. This demo can’t connect you. If nobody picked up, would you want to leave a message for the team?", [
      ["Show me a message with no callback.", "humanNote"],
      ["No message, thanks.", "decline"]
    ]);
    screen("humanNote", "Here’s the sample message. Nothing was sent.", [], {
      Team: "Reception", Request: "A person was requested. Transfer unavailable.", Callback: "Declined"
    });
    screen("decline", "No note drafted and no callback requested. Nothing has changed.");

    screen("move", "Imagine your review is set for Tuesday at 10 am Central. I can’t check the calendar here. What would you like to change?", [
      ["Move it to Thursday at 3 pm.", "zone"],
      ["Cancel the meeting.", "cancel.permission"],
      ["Keep Tuesday as it is.", "keep"]
    ]);
    screen("keep", "The sample meeting stays on Tuesday at 10 am Central. No change requested.");
    screen("zone", "Which time zone should I put beside 3 pm? Tuesday stays in place until the team confirms a change.", [
      ["Central time.", "central.permission"],
      ["Pacific time.", "pacific.permission"],
      ["I’m not sure yet.", "unsure.permission"]
    ]);
    screen("route", "What’s the message about? Choose a fictional example. Please keep personal details out of the demo.", [
      ["I need help with after-hours calls.", "pilot"],
      ["My project deadline changed.", "date.permission"],
      ["I have a billing question.", "invoice.permission"],
      ["I spotted an issue in a proof.", "proof.permission"]
    ]);
    screen("pilot", "For a 24/7 AI Receptionist setup, Ivy would ask what your own desk should handle. Which example fits?", [
      ["Answer routine questions.", "answers.permission"],
      ["Take messages if no one picks up.", "backup.permission"]
    ]);
    screen("faq", "What would you like to know?", [
      ["Can you visit or work on location?", "visit"],
      ["Can you fly a drone for a shoot?", "flight"],
      ["Can you print and ship a model?", "physical"],
      ["Which services are remote?", "scope"],
      ["What does a receptionist cost?", "price"],
      ["Which payment methods are supported?", "payment"],
      ["Is this a real call?", "privacy"]
    ]);
    screen("scope", "Foxy AI is based in Springfield, Missouri. Remote projects include websites, video edits, CAD design and tour finishing. Which example interests you?", [
      ["A tour from my own phone scan.", "scan"],
      ["Editing my existing drone footage.", "reel"],
      ["A website review.", "site.permission"]
    ]);
    screen("scan", "The remote option starts with your own Matterport Capture phone scan. Do you already have one?", [
      ["Yes, I have a scan.", "tour.permission"],
      ["I need someone to scan on site.", "visit"]
    ]);
    screen("reel", "Remote editing uses footage you supply and have rights to use. Is that what you need?", [
      ["Yes, just the edit.", "edit.permission"],
      ["I need someone to fly the drone.", "flight"]
    ]);
    screen("price", "Ivy handles new inquiries. Your team’s hours, common questions and backup route would help with a quote. I can show a sample inquiry.", [
      ["Show me an after-hours example.", "pilot"],
      ["No note, thanks.", "decline"]
    ]);
    screen("payment", "Payment options include Square Invoice, PayPal Business, Stripe and Crypto USD (Coinbase Business/BitPay). This demo can’t accept payments or payment details.");
    screen("privacy", "This is a local script. No microphone, live chat or phone connection is active. Restart clears your choices. Phone desk launching shortly.");
    screen("visit", restricted + ". Visits, on-site scans, shoots and local fulfillment require separate owner review and approval. No pricing or scheduling is available.");
    screen("flight", restricted + ". Flights require prior owner approval and FAA Part 107 confirmation. No pricing or scheduling is available.");
    screen("physical", restricted + ". Physical printing and shipping are on hold.");

    // Notes are constructed from the final choice only. Earlier guesses and
    // discarded callback windows cannot leak into a revised draft.
    const requests = {
      deadline: ["Web producer", "Check a Friday launch. Date and availability unconfirmed."],
      later: ["Web producer", "Check a launch next week. Confirm the date."],
      fridayCall: ["Web producer", "Discuss the website. No launch date requested.", "Friday afternoon"],
      monday: ["Web producer", "Discuss the website. No launch date requested.", "Monday morning"],
      noon: ["Host", "Check noon arrival. Standard check-in remains 4 pm."],
      two: ["Host", "Check 2 pm arrival. Standard check-in remains 4 pm."],
      editStatus: ["Backup desk", "Editor unavailable. Check progress on the video edit."],
      central: ["Maren · Reception", "Review meeting requested for Thursday at 3 pm Central. Keep Tuesday pending confirmation."],
      pacific: ["Maren · Reception", "Review meeting requested for Thursday at 3 pm Pacific. Keep Tuesday pending confirmation."],
      unsure: ["Maren · Reception", "Clarify time zone before proposing a new slot. Keep Tuesday."],
      cancel: ["Maren · Reception", "Review a cancellation request. Tuesday remains on the calendar."],
      date: ["Rowan · Operations", "Check a deadline change. No new delivery date agreed."],
      invoice: ["Nell · Billing", "Review an invoice question privately. No payment details collected."],
      proof: ["Kit · Studio", "Review a correction to the latest proof."],
      answers: ["Ivy · Intake", "Explore after-hours answers to routine questions."],
      backup: ["Ivy · Intake", "Explore a backup message route for missed calls."],
      tour: ["Ivy · Intake", "Review remote processing for a client-supplied scan."],
      edit: ["Ivy · Intake", "Review an edit using client-supplied footage only."],
      site: ["Ivy · Intake", "Discuss a remote website review."]
    };
    for (const [id, [team, request, time]] of Object.entries(requests)) {
      const next = id + ".follow";
      if (id !== "fridayCall" && id !== "deadline") {
        screen(id + ".permission", "“" + request + "” May I draft that note?", [
          ["Yes, draft it.", next],
          ["No note, thanks.", "decline"]
        ]);
      }
      screen(next, "Would you also like a callback in this example?", [
        ["Yes, " + (time || "next business morning") + ".", id + ".yes"],
        ["No callback, just the note.", id + ".no"],
        ["Discard the note.", "decline"]
      ]);
      for (const answer of ["yes", "no"]) {
        const callback = answer === "yes"
          ? (time || "Next business morning") + " requested. Confirm date and time zone."
          : "Declined";
        screen(id + "." + answer, "Here’s the team’s draft. Nothing was sent or scheduled.", [], {
          Team: team, Request: request, Callback: callback
        });
      }
    }
    return screens;
  }

  const icons = {
    headset: "M3 15v-3a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-4M3 12h4v6H5a2 2 0 0 1-2-2zM21 12h-4v6h3",
    calendar: "M3 6q0-2 2-2h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2zM7 2v4M17 2v4M3 9h18M8 15l3 3 5-6",
    pencil: "M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4M13 21h8",
    chat: "M6 18 3 21V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3zM8 9h8M8 13h5",
    next: "m9 6 6 6-6 6",
    reset: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
    back: "M20 12H4m7-7-7 7 7 7",
    close: "M5 5l14 14M19 5 5 19",
    person: "M4 21a8 7 0 0 1 16 0M8 7a4 4 0 1 1 8 0a4 4 0 0 1-8 0",
    history: "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3"
  };
  function icon(name) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const path = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    path.setAttribute("d", icons[name]);
    svg.append(path);
    return svg;
  }
  function el(type, id, text) {
    const node = document.createElement(type);
    if (id) node.id = id;
    if (text) node.textContent = text;
    return node;
  }
  function button(id, label, symbol, action) {
    const node = el("button", id);
    node.type = "button";
    if (symbol) node.append(icon(symbol));
    if (label) node.append(el("span", null, label));
    node.addEventListener("click", action);
    return node;
  }

  class Receptionist extends HTMLElement {
    static get observedAttributes() { return ["floating"]; }

    constructor() {
      super();
      const root = this.attachShadow({mode: "open"});
      const css = el("link");
      css.rel = "stylesheet";
      css.href = asset("receptionist.css");
      const path = [{id: "start"}];
      const launcher = button("launcher", "Try the receptionist", "chat", () => {
        this.place(true);
        focusTop(transcript.hidden ? prompt : resume);
      });
      launcher.setAttribute("aria-controls", "panel");
      const panel = el("section", "panel");
      panel.setAttribute("aria-label", "Foxy AI scripted receptionist demo");
      const bar = el("div", "bar");
      const avatar = el("img");
      avatar.src = asset("maren.png");
      avatar.alt = "";
      avatar.width = avatar.height = 52;
      const identity = el("div", "identity");
      identity.append(el("strong", null, "Maren"), el("span", null, "Reception & Scheduling"));
      const dismiss = () => {
        this.place(false);
        launcher.focus();
      };
      const close = button("close", "", "close", dismiss);
      close.setAttribute("aria-label", "Minimize receptionist");
      bar.append(avatar, identity, button("reset", "Restart", "reset", restart), close);

      const content = el("div", "content");
      const privacy = el("p", "privacy");
      privacy.append(icon("lock"), el("span", null, "Scripted demo · No calls or data sent"));
      const turn = el("div", "turn");
      const prompt = el("div", "prompt");
      prompt.tabIndex = -1;
      prompt.setAttribute("role", "group");
      prompt.setAttribute("aria-label", "Maren");
      const caller = el("p", "caller");
      const message = el("p", "message");
      const note = el("dl", "note");
      prompt.append(caller, message, note);
      const guide = el("div", "guide");
      const cue = el("h2", "cue");
      const back = button("back", "Back", "back", () => {
        if (path.length > 1) path.pop();
        render();
      });
      guide.append(cue, back);
      const choices = el("div", "choices");
      choices.setAttribute("role", "group");
      choices.setAttribute("aria-labelledby", "cue");
      turn.append(prompt, guide, choices);
      const tools = el("div", "tools");
      const person = button("person", "Ask for a person", "person",
        () => advance("I’d like a person.", "human"));
      const history = button("history", "Transcript", "history", showHistory);
      history.setAttribute("aria-controls", "transcript");
      tools.append(person, history);
      const transcript = el("div", "transcript");
      const resume = button("resume", "Return to conversation", "back", () => render());
      const list = el("ol", "list");
      list.setAttribute("aria-label", "Conversation so far");
      transcript.append(resume, list);
      const disclosure = el("p", "disclosure",
        "Maren is a Foxy AI assistant role. Foxy AI is an AI-assisted service.");
      content.append(privacy, turn, tools, transcript, disclosure);
      panel.append(bar, content);
      root.append(css, launcher, panel);
      panel.addEventListener("keydown", event => {
        if (event.key === "Escape" && !close.hidden) {
          event.stopPropagation();
          dismiss();
        }
      });
      this.place = open => {
        const floating = this.hasAttribute("floating");
        close.hidden = !floating;
        panel.hidden = floating && !open;
        launcher.hidden = !panel.hidden;
        launcher.setAttribute("aria-expanded", String(!panel.hidden));
      };
      function restart() {
        path.length = 1;
        render();
      }
      function advance(reply, id) {
        path.push({id, reply});
        render();
      }
      function focusTop(target) {
        content.scrollTop = 0;
        target.focus({preventScroll: true});
        target.scrollIntoView({block: "nearest"});
      }
      function showHistory() {
        list.replaceChildren();
        for (const {id, reply} of path) {
          const step = screens[id];
          if (reply) list.append(el("li", null, "You — " + reply));
          list.append(el("li", null, "Maren — " + step.message));
          for (const [key, value] of Object.entries(step.note || {})) {
            list.append(el("li", null, key + " — " + value));
          }
        }
        turn.hidden = tools.hidden = true;
        transcript.hidden = false;
        focusTop(resume);
      }
      function render(moveFocus = true) {
        const {id, reply} = path.at(-1);
        const step = screens[id];
        const done = !step.replies.length;
        transcript.hidden = true;
        list.replaceChildren();
        turn.hidden = tools.hidden = false;
        caller.hidden = !reply;
        caller.textContent = reply || "";
        message.textContent = step.message;
        note.replaceChildren();
        note.hidden = !step.note;
        for (const [key, value] of Object.entries(step.note || {})) {
          note.append(el("dt", null, key), el("dd", null, value));
        }
        prompt.setAttribute("aria-describedby", step.note ? "message note" : "message");
        back.hidden = history.hidden = path.length === 1;
        person.hidden = done || id === "human";
        cue.textContent = done ? "Example complete" : "Choose a reply";
        choices.replaceChildren();
        for (const [text, target, symbol] of step.replies) {
          const choice = button(null, text, symbol, () => advance(text, target));
          choice.append(icon("next"));
          choices.append(choice);
        }
        if (done) choices.append(button(null, "Try another example", "reset", restart));
        if (moveFocus) focusTop(prompt);
      }
      render(false);
    }

    connectedCallback() { this.place(false); }
    attributeChangedCallback() { this.place(false); }
  }
  customElements.define(tag, Receptionist);
})();
