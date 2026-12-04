document.addEventListener("DOMContentLoaded", () => {
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            currentObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  document.querySelectorAll("[data-carousel]").forEach((carousel) => {
    const viewport = carousel.querySelector(".carousel-viewport");
    const slides = Array.from(carousel.querySelectorAll("[data-carousel-slide]"));
    const dotsContainer = carousel.querySelector("[data-carousel-dots]");
    if (!viewport || slides.length < 2 || !dotsContainer) return;

    let activeIndex = 0;
    const scrollToSlide = (slide) => {
      const left =
        slide.getBoundingClientRect().left -
        viewport.getBoundingClientRect().left +
        viewport.scrollLeft;
      viewport.scrollTo({ left, behavior: "smooth" });
    };
    const dots = slides.map((slide, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "carousel-dot";
      dot.setAttribute("aria-label", `Mostrar producto ${index + 1}`);
      dot.addEventListener("click", () => scrollToSlide(slide));
      dotsContainer.appendChild(dot);
      return dot;
    });

    const updateActiveDot = () => {
      const viewportCenter = viewport.scrollLeft + viewport.clientWidth / 2;
      activeIndex = slides.reduce((closestIndex, slide, index) => {
        const slideCenter =
          slide.getBoundingClientRect().left +
          slide.clientWidth / 2 -
          viewport.getBoundingClientRect().left +
          viewport.scrollLeft;
        const currentDistance = Math.abs(
          slides[closestIndex].getBoundingClientRect().left +
            slides[closestIndex].clientWidth / 2 -
            viewport.getBoundingClientRect().left +
            viewport.scrollLeft -
            viewportCenter
        );
        return Math.abs(slideCenter - viewportCenter) < currentDistance
          ? index
          : closestIndex;
      }, 0);
      dots.forEach((dot, index) => {
        dot.classList.toggle("is-active", index === activeIndex);
        dot.setAttribute("aria-current", index === activeIndex ? "true" : "false");
      });
    };

    carousel
      .querySelector("[data-carousel-previous]")
      ?.addEventListener("click", () => {
        const nextIndex = (activeIndex - 1 + slides.length) % slides.length;
        scrollToSlide(slides[nextIndex]);
      });
    carousel.querySelector("[data-carousel-next]")?.addEventListener("click", () => {
      const nextIndex = (activeIndex + 1) % slides.length;
      scrollToSlide(slides[nextIndex]);
    });
    viewport.addEventListener("scroll", updateActiveDot, { passive: true });
    updateActiveDot();
  });
});
