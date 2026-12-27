(function () {
    function loadTikTok(button) {
        const host = button.closest("[data-embed='tiktok']");
        if (!host || host.dataset.loaded) return;
        const uniqueId = host.getAttribute("data-unique-id");
        const cite = host.getAttribute("data-cite");
        host.innerHTML = "";
        const quote = document.createElement("blockquote");
        quote.className = "tiktok-embed";
        quote.setAttribute("cite", cite);
        quote.setAttribute("data-unique-id", uniqueId);
        quote.setAttribute("data-embed-type", "creator");
        const section = document.createElement("section");
        const link = document.createElement("a");
        link.href = cite;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "@" + uniqueId;
        section.append(link);
        quote.append(section);
        host.append(quote);
        const script = document.createElement("script");
        script.src = "https://www.tiktok.com/embed.js";
        script.async = true;
        document.head.append(script);
        host.dataset.loaded = "true";
    }

    function loadSoundCloud(button) {
        const host = button.closest("[data-embed='soundcloud']");
        if (!host || host.dataset.loaded) return;
        const src = host.getAttribute("data-src");
        const title = host.getAttribute("data-title") || "SoundCloud player";
        const iframe = document.createElement("iframe");
        iframe.className = host.getAttribute("data-player-class") || "skyline-music-player";
        iframe.title = title;
        iframe.width = "100%";
        iframe.height = "520";
        iframe.loading = "lazy";
        iframe.allow = "autoplay; encrypted-media";
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        iframe.src = src;
        host.replaceChildren(iframe);
        host.dataset.loaded = "true";
    }

    function loadYouTube(button) {
        const host = button.closest("[data-embed='youtube']");
        if (!host || host.dataset.loaded) return;
        const id = host.getAttribute("data-video-id");
        const title = host.getAttribute("data-title") || "NEWITT Media film";
        const iframe = document.createElement("iframe");
        iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0";
        iframe.title = title;
        iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        host.replaceChildren(iframe);
        host.dataset.loaded = "true";
    }

    document.querySelectorAll("[data-embed-load]").forEach(function (button) {
        button.addEventListener("click", function () {
            const kind = button.getAttribute("data-embed-load");
            if (kind === "tiktok") loadTikTok(button);
            if (kind === "soundcloud") loadSoundCloud(button);
            if (kind === "youtube") loadYouTube(button);
        });
    });
})();
