"use strict";

if (customElements.get("foxy-receptionist")) {
  const widget = document.querySelector("foxy-receptionist");
  const views = document.querySelector(".views");
  views.hidden = false;
  for (const button of views.querySelectorAll("button")) {
    button.addEventListener("click", () => {
      const floating = button.id === "floating";
      widget.toggleAttribute("floating", floating);
      document.body.classList.toggle("compact", floating);
      for (const option of views.querySelectorAll("button")) {
        option.setAttribute("aria-pressed", String(option === button));
      }
    });
  }
}
