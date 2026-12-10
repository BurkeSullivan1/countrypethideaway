// Function to load components and reinitialize Bootstrap
document.addEventListener("DOMContentLoaded", function() {
    // Load navigation bar and footer
    const loadComponent = (selector, url) => {
        fetch(url)
            .then(response => response.text())
            .then(data => {
                const target = document.querySelector(selector);
                if (!target) return;
                target.innerHTML = data;
                // Set the current year dynamically after loading the footer
                if (selector === '#footer-placeholder') {
                    const yearElement = document.getElementById('year');
                    if (yearElement) {
                        yearElement.textContent = new Date().getFullYear();
                    }
                }
            })
            .catch(error => console.error(`Error loading ${url}: `, error));
    };

    loadComponent('#navbar-placeholder', '../assets/navbar.html');
    loadComponent('#footer-placeholder', '../assets/footer.html');

    // Initialize the slider
    const initSlider = (sliderId) => {
        const slider = document.getElementById(sliderId);
        if (!slider) return;
        const slides = slider.querySelectorAll('.cascade-slider_item');
        const dots = slider.querySelectorAll('.cascade-slider_dot');
        const prevButton = slider.querySelector('[data-action="prev"]');
        const nextButton = slider.querySelector('[data-action="next"]');

        if (!slides.length || !prevButton || !nextButton) return;

        let currentIndex = 0;

        const updateSlider = () => {
            slides.forEach((slide, index) => {
                slide.classList.remove('now', 'next', 'prev');
                if (index === currentIndex) {
                    slide.classList.add('now');
                } else if (index === (currentIndex + 1) % slides.length) {
                    slide.classList.add('next');
                } else if (index === (currentIndex - 1 + slides.length) % slides.length) {
                    slide.classList.add('prev');
                }
            });

            dots.forEach((dot, index) => {
                dot.classList.toggle('cur', index === currentIndex);
            });
        };

        const goToSlide = (index) => {
            currentIndex = (index + slides.length) % slides.length;
            updateSlider();
        };

        prevButton.addEventListener('click', () => goToSlide(currentIndex - 1));
        nextButton.addEventListener('click', () => goToSlide(currentIndex + 1));

        dots.forEach((dot, index) => {
            dot.addEventListener('click', () => goToSlide(index));
        });

        updateSlider();
    };

    // Initialize all sliders
    initSlider('cascade-slider');
    initSlider('cascade-slider2');
    initSlider('cascade-slider3');
    initSlider('cascade-slider4');

    // Improve image loading performance for heavy gallery/slider pages.
    document.querySelectorAll('.cascade-slider_item img').forEach((img) => {
        if (!img.hasAttribute('loading')) img.setAttribute('loading', 'lazy');
        if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
    });

    // Dynamic years of experience for staff members
    const updateExperienceYears = () => {
        const currentYear = new Date().getFullYear();
        const startYears = {
            'mindy-years': 1985,
            'randy-years': 1999,
            'melissa-years': 2013
        };
        for (const id in startYears) {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = currentYear - startYears[id];
            }
        }
    };

    updateExperienceYears();
});
