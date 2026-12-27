(function () {
    const galleryItems = document.querySelectorAll(".skyline-gallery-item");
    const lightbox = document.getElementById("skyline-lightbox");
    const lightboxImage = document.getElementById("skyline-lightbox-image");
    const closeButton = document.getElementById("skyline-lightbox-close");

    if (!galleryItems.length || !lightbox || !lightboxImage || !closeButton) {
        return;
    }

    let previousFocus;

    function openLightbox(item) {
        const image = item.getAttribute("data-full-image");
        const thumbnail = item.querySelector("img");
        if (!image) {
            return;
        }

        lightboxImage.src = image;
        lightboxImage.alt = thumbnail
            ? thumbnail.alt
            : "NEWITT Skyline Media aerial photograph";
        lightbox.classList.add("active");
        lightbox.setAttribute("aria-hidden", "false");
        previousFocus = item;
        document.body.style.overflow = "hidden";
        closeButton.focus();
    }

    function closeLightbox() {
        lightbox.classList.remove("active");
        lightbox.setAttribute("aria-hidden", "true");
        lightboxImage.removeAttribute("src");
        document.body.style.overflow = "";
        previousFocus?.focus();
    }

    galleryItems.forEach(function (item) {
        item.addEventListener("click", function () {
            openLightbox(item);
        });
    });

    closeButton.addEventListener("click", closeLightbox);

    lightbox.addEventListener("click", function (event) {
        if (event.target === lightbox) {
            closeLightbox();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (!lightbox.classList.contains("active")) return;
        if (event.key === "Escape") closeLightbox();
        if (event.key === "Tab") {
            event.preventDefault();
            closeButton.focus();
        }
    });
})();
