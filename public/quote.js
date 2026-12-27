(function () {
    const form = document.querySelector("[data-quote-form]");
    if (!form) return;

    const status = form.querySelector("[data-quote-status]");
    const businessEmail = "ian.newitt@gmail.com";

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        const data = new FormData(form);
        const name = String(data.get("name") || "").trim();
        const email = String(data.get("email") || "").trim();
        const project = String(data.get("project") || "").trim();
        const date = String(data.get("date") || "").trim();
        const location = String(data.get("location") || "").trim();
        const message = String(data.get("message") || "").trim();

        if (!name || !email || !project || !location || !message) {
            if (status) status.textContent = "Please complete name, email, project type, location and message.";
            return;
        }

        const subject = "Quote request: " + project + " — " + name;
        const body = [
            "Name: " + name,
            "Email: " + email,
            "Project type: " + project,
            "Preferred date: " + (date || "Not specified"),
            "Location: " + location,
            "",
            message
        ].join("\n");

        window.location.href = "mailto:" + businessEmail
            + "?subject=" + encodeURIComponent(subject)
            + "&body=" + encodeURIComponent(body);

        if (status) status.textContent = "Your email app should open with the quote request. If it does not, write to " + businessEmail + ".";
    });
})();
