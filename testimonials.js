// Avis clients (captures d'écran) affichés en slider continu en bas de page
const TESTIMONIALS = [
  "images/testimonials/avis-01.jpg",
  "images/testimonials/avis-02.jpg",
  "images/testimonials/avis-03.jpg",
  "images/testimonials/avis-04.jpg",
  "images/testimonials/avis-05.jpg",
  "images/testimonials/avis-06.jpg",
  "images/testimonials/avis-07.jpg",
  "images/testimonials/avis-08.jpg",
  "images/testimonials/avis-09.jpg",
  "images/testimonials/avis-10.jpg",
  "images/testimonials/avis-11.jpg",
  "images/testimonials/avis-12.jpg",
  "images/testimonials/avis-13.jpg",
  "images/testimonials/avis-14.jpg"
];

if (typeof document !== "undefined" && TESTIMONIALS.length) {
  const footer = document.querySelector(".site-footer");
  if (footer) {
    const cardsHtml = TESTIMONIALS.map(
      (src, i) =>
        `<div class="testimonial-card"><img src="${src}" alt="Avis cliente satisfaite NIA Store ${i + 1}" loading="lazy"></div>`
    ).join("");

    const section = document.createElement("section");
    section.className = "testimonials-section";
    section.setAttribute("aria-labelledby", "testimonials-title");
    section.innerHTML = `
      <div class="testimonials-header">
        <span class="testimonials-pill">AVIS CLIENTS</span>
        <h2 id="testimonials-title" class="testimonials-heading">NOS CLIENTS SATISFAITS</h2>
      </div>
      <div class="testimonials-viewport">
        <div class="testimonials-track">
          <div class="testimonials-group">${cardsHtml}</div>
          <div class="testimonials-group" aria-hidden="true">${cardsHtml}</div>
        </div>
      </div>
    `;
    footer.parentNode.insertBefore(section, footer);

    const lightbox = document.createElement("div");
    lightbox.className = "modal-backdrop";
    lightbox.hidden = true;
    lightbox.innerHTML = `<img class="testimonial-lightbox-img" src="" alt="Avis cliente agrandi">`;
    document.body.appendChild(lightbox);
    const lbImg = lightbox.querySelector("img");

    section.addEventListener("click", (e) => {
      const img = e.target.closest(".testimonial-card img");
      if (!img) return;
      lbImg.src = img.src;
      lightbox.hidden = false;
    });
    lightbox.addEventListener("click", () => {
      lightbox.hidden = true;
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !lightbox.hidden) lightbox.hidden = true;
    });
  }
}
