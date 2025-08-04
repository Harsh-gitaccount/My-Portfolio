// ========================================
// OPTIMIZED PORTFOLIO JAVASCRIPT
// ========================================

// Loading Screen with Progress
window.addEventListener('load', () => {
    const loader = document.querySelector('.loader-container');
    let progress = 0;
    const progressBar = document.querySelector('.loader-bar');
    
    const progressInterval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress > 100) progress = 100;
        
        if (progressBar) {
            progressBar.style.width = progress + '%';
        }
        
        if (progress >= 100) {
            clearInterval(progressInterval);
            setTimeout(() => {
                loader.style.opacity = '0';
                setTimeout(() => {
                    loader.style.display = 'none';
                    document.body.style.overflow = 'auto';
                }, 500);
            }, 800);
        }
    }, 100);
});

// Scroll Progress Bar
window.addEventListener('scroll', () => {
    const scrollProgress = document.querySelector('.progress-bar');
    const scrollTop = window.pageYOffset;
    const docHeight = document.body.offsetHeight - window.innerHeight;
    const scrollPercent = (scrollTop / docHeight) * 100;
    
    if (scrollProgress) {
        scrollProgress.style.width = scrollPercent + '%';
    }
});

// Navigation Functionality
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');
const navLinks = document.querySelectorAll('.nav-link');
const navbar = document.querySelector('.navbar');
const backToTopBtn = document.getElementById('backToTop');

// Toggle mobile menu
if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
        document.body.style.overflow = navMenu.classList.contains('active') ? 'hidden' : 'auto';
    });
}

// Close mobile menu when clicking on a link
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        hamburger?.classList.remove('active');
        navMenu?.classList.remove('active');
        document.body.style.overflow = 'auto';
    });
});

// Smooth scrolling for navigation links
navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href');
        const targetSection = document.querySelector(targetId);
        
        if (targetSection) {
            const offsetTop = targetSection.offsetTop - 50;
            window.scrollTo({
                top: offsetTop,
                behavior: 'smooth'
            });
        }
    });
});

// Unified Scroll Handler (Performance Optimized)
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

const handleScroll = throttle(() => {
    const sections = document.querySelectorAll('section');
    const scrollPos = window.scrollY + 100;
    const scrolled = window.pageYOffset;

    // Navbar scroll effect
    if (window.scrollY > 50) {
        navbar?.classList.add('scrolled');
    } else {
        navbar?.classList.remove('scrolled');
    }

    // Back to top button visibility
    if (window.scrollY > 500) {
        backToTopBtn?.classList.add('visible');
    } else {
        backToTopBtn?.classList.remove('visible');
    }

    // Active section highlighting
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.offsetHeight;
        const sectionId = section.getAttribute('id');
        const navLink = document.querySelector(`a[href="#${sectionId}"]`);

        if (scrollPos >= sectionTop && scrollPos < sectionTop + sectionHeight) {
            navLinks.forEach(link => link.classList.remove('active'));
            navLink?.classList.add('active');
        }
    });

    // Subtle Parallax Effect for Shapes
    const shapes = document.querySelectorAll('.shape');
    shapes.forEach((shape, index) => {
        const speed = 0.2 + (index * 0.05);
        const yPos = -(scrolled * speed);
        shape.style.transform = `translateY(${yPos}px)`;
    });
}, 16);

window.addEventListener('scroll', handleScroll);

// Back to Top Button
backToTopBtn?.addEventListener('click', () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
});

// Intersection Observer for animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
        }
    });
}, observerOptions);

// Skills Animation Observer
const skillBars = document.querySelectorAll('.skill-bar');
const skillsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const skillBar = entry.target;
            const level = skillBar.dataset.level;
            skillBar.style.width = `${level}%`;
            skillsObserver.unobserve(entry.target);
        }
    });
}, observerOptions);

skillBars.forEach(bar => {
    skillsObserver.observe(bar);
});

// Enhanced Counter Animation with Easing
function animateCountersAdvanced() {
    const counters = document.querySelectorAll('.stat-number');
    
    counters.forEach((counter, index) => {
        const target = parseInt(counter.getAttribute('data-count'));
        const duration = 2000 + (index * 200);
        const startTime = performance.now();
        
        function easeOutQuart(t) {
            return 1 - (--t) * t * t * t;
        }
        
        function updateCounter(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easedProgress = easeOutQuart(progress);
            const currentValue = Math.floor(easedProgress * target);
            
            counter.textContent = currentValue;
            
            if (progress === 1) {
                counter.style.transform = 'scale(1.1)';
                setTimeout(() => {
                    counter.style.transform = 'scale(1)';
                }, 200);
            }
            
            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            }
        }
        
        setTimeout(() => {
            requestAnimationFrame(updateCounter);
        }, index * 100);
    });
}

// Stats Observer
const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            animateCountersAdvanced();
            statsObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.5 });

// Enhanced Typing Effect
const phrases = [
    'Software Developer',
    'Java Full Stack Developer',
    'Backend Specialist',
    'Problem Solver'
];

let phraseIndex = 0;
let charIndex = 0;
let isDeleting = false;

function typeEffect() {
    const taglineText = document.querySelector('.tagline-text');
    if (!taglineText) return;
    
    const currentPhrase = phrases[phraseIndex];
    
    if (isDeleting) {
        taglineText.textContent = currentPhrase.substring(0, charIndex - 1);
        charIndex--;
    } else {
        taglineText.textContent = currentPhrase.substring(0, charIndex + 1);
        charIndex++;
    }
    
    let typeSpeed = isDeleting ? 50 : 100;
    
    if (!isDeleting && charIndex === currentPhrase.length) {
        typeSpeed = 2000;
        isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        typeSpeed = 500;
    }
    
    setTimeout(typeEffect, typeSpeed);
}

// Project Data and Modal Functionality
const projectData = {
    1: {
        title: 'Mantraaq Website',
        description: 'A modern, user-friendly business website featuring contemporary design principles, integrated contact forms, and seamless social media integration. The project showcases responsive design techniques and modern web development practices. Built with clean HTML structure, advanced CSS styling, and interactive JavaScript functionality. Hosted on Hostinger with custom domain integration and deployed through Vercel for continuous deployment synced with GitHub repository.',
        tech: ['HTML', 'CSS', 'JavaScript', 'Responsive Design', 'Hostinger', 'Vercel'],
        links: [
            { text: 'View on GitHub', url: 'https://github.com/Harsh-gitaccount/MANTRAAQ-WEBSITE', icon: 'fab fa-github' },
            { text: 'View Live Site', url: 'https://mantraaq.com', icon: 'fas fa-external-link-alt' }
        ]
    },
    2: {
        title: 'Ecommerce API',
        description: 'A comprehensive backend API solution for e-commerce platforms built with Spring Boot framework. Features robust security implementation using JWT authentication and Spring Security for user management and authorization. Includes RESTful endpoints for product management, user authentication, cart operations, and order processing. Database integration with MySQL for persistent data storage and management.',
        tech: ['Java 17', 'Spring Boot', 'Spring Security', 'Spring Data JPA', 'MySQL', 'JWT Authentication'],
        links: [
            { text: 'View on GitHub', url: 'https://github.com/Harsh-gitaccount/ecommerce-api', icon: 'fab fa-github' }
        ]
    },
    3: {
        title: 'Online Shopping Webapp',
        description: 'A full-stack e-commerce web application designed with real-world use cases in mind. This comprehensive system powers essential features of an online store including secure user authentication, role-based access control (Admin/Customer), dynamic shopping cart handling, and complete order management system. Built using Spring MVC architecture with JSP for dynamic web pages and JSTL for enhanced functionality.',
        tech: ['Java 17', 'Spring MVC', 'Spring Security', 'JSP', 'JSTL', 'MySQL', 'Maven'],
        links: [
            { text: 'View on GitHub', url: 'https://github.com/Harsh-gitaccount/Online-Shopping-webapp', icon: 'fab fa-github' }
        ]
    },
    4: {
        title: 'Ticket Bud API',
        description: 'A specialized Spring Boot application designed for train ticket booking system focusing on London to France routes. The application provides comprehensive REST API endpoints for managing users, handling receipt generation, and seat allocation management. Features include user registration and authentication, ticket booking workflow, seat selection and management, and receipt generation for completed bookings.',
        tech: ['Java 17', 'Spring Boot', 'MySQL', 'REST API', 'Ticket Management'],
        links: [
            { text: 'View on GitHub', url: 'https://github.com/Harsh-gitaccount/ticket-bud-api', icon: 'fab fa-github' }
        ]
    }
};

// Modal Elements
const modal = document.getElementById('projectModal');
const modalTitle = document.querySelector('.modal-title');
const modalDescription = document.querySelector('.modal-description');
const modalTech = document.querySelector('.modal-tech');
const modalLinks = document.querySelector('.modal-links');
const modalClose = document.querySelector('.modal-close');
const modalOverlay = document.querySelector('.modal-overlay');
const viewDetailsButtons = document.querySelectorAll('.view-details');

// Open modal
viewDetailsButtons.forEach(button => {
    button.addEventListener('click', (e) => {
        e.stopPropagation();
        const projectCard = button.closest('.project-card');
        const projectId = projectCard.dataset.project;
        const project = projectData[projectId];

        if (project && modal) {
            modalTitle.textContent = project.title;
            modalDescription.textContent = project.description;
            
            modalTech.innerHTML = '';
            project.tech.forEach(tech => {
                const techTag = document.createElement('span');
                techTag.className = 'tech-tag';
                techTag.textContent = tech;
                modalTech.appendChild(techTag);
            });

            modalLinks.innerHTML = '';
            project.links.forEach(link => {
                const linkElement = document.createElement('a');
                linkElement.href = link.url;
                linkElement.target = '_blank';
                linkElement.className = 'modal-link';
                linkElement.innerHTML = `<i class="${link.icon}"></i> ${link.text}`;
                modalLinks.appendChild(linkElement);
            });

            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';
        }
    });
});

// Close modal functions
function closeModal() {
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

modalClose?.addEventListener('click', closeModal);
modalOverlay?.addEventListener('click', closeModal);
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

// Contact Form with Formspree and Validation
const contactForm = document.getElementById('contactForm');
const submitBtn = document.getElementById('submitBtn');
const successBox = document.getElementById('successMessage');
const errorBox = document.getElementById('errorMessage');
const retryBtn = document.getElementById('retryBtn');

// Real-time Form Validation
function addFormValidation() {
    const inputs = document.querySelectorAll('.form-group input, .form-group textarea');
    
    inputs.forEach(input => {
        input.addEventListener('input', (e) => {
            validateField(e.target);
        });
        
        input.addEventListener('focus', (e) => {
            e.target.parentElement.classList.add('focused');
        });
        
        input.addEventListener('blur', (e) => {
            if (!e.target.value) {
                e.target.parentElement.classList.remove('focused');
            }
        });
    });
}

function validateField(field) {
    const parent = field.parentElement;
    let isValid = true;
    
    parent.classList.remove('valid', 'invalid');
    
    if (field.type === 'email') {
        isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value);
    } else if (field.required) {
        isValid = field.value.trim() !== '';
    }
    
    if (field.value !== '') {
        parent.classList.add(isValid ? 'valid' : 'invalid');
    }
}

// Contact Form Submission
if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const originalHTML = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        submitBtn.disabled = true;

        if (successBox) successBox.style.display = 'none';
        if (errorBox) errorBox.style.display = 'none';

        try {
            const response = await fetch(contactForm.action, {
                method: 'POST',
                body: new FormData(contactForm),
                headers: { Accept: 'application/json' }
            });

            if (!response.ok) throw new Error('Network error');

            contactForm.reset();
            contactForm.style.display = 'none';
            if (successBox) successBox.style.display = 'block';

            setTimeout(() => {
                contactForm.style.display = 'block';
                if (successBox) successBox.style.display = 'none';
                submitBtn.innerHTML = originalHTML;
                submitBtn.disabled = false;
            }, 5000);

        } catch (error) {
            contactForm.style.display = 'none';
            if (errorBox) errorBox.style.display = 'block';
            submitBtn.innerHTML = originalHTML;
            submitBtn.disabled = false;
        }
    });
}

// Retry button and form reset
retryBtn?.addEventListener('click', () => {
    if (errorBox) errorBox.style.display = 'none';
    contactForm.style.display = 'block';
});

contactForm?.addEventListener('reset', () => {
    setTimeout(() => {
        contactForm.querySelectorAll('label').forEach(label => {
            label.style.top = '1.2rem';
            label.style.fontSize = '1rem';
            label.style.background = 'transparent';
            label.style.color = 'var(--text-muted)';
        });
    }, 50);
});

// Enhanced Project Card 3D Interactions
function initializeProjectCards() {
    const projectCards = document.querySelectorAll('.project-card');
    
    projectCards.forEach(card => {
        // 3D tilt effect on mouse move
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const rotateX = (y - centerY) / 10;
            const rotateY = (centerX - x) / 10;
            
            card.style.transform = `
                translateY(-15px) 
                perspective(1000px) 
                rotateX(${-rotateX}deg) 
                rotateY(${rotateY}deg) 
                translateZ(20px)
            `;
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0) perspective(1000px) rotateX(0) rotateY(0) translateZ(0)';
        });

        // Image scaling
        const projectImage = card.querySelector('.project-placeholder');
        if (projectImage) {
            card.addEventListener('mouseenter', () => {
                projectImage.style.transform = 'scale(1.1)';
                projectImage.style.transition = 'transform 0.3s ease';
            });
            
            card.addEventListener('mouseleave', () => {
                projectImage.style.transform = 'scale(1)';
            });
        }
    });
}

// Enhanced Profile Card 3D Tilt
function initializeProfileCard() {
    const profileCard = document.querySelector('.profile-card');
    if (profileCard) {
        profileCard.addEventListener('mousemove', (e) => {
            const rect = profileCard.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const rotateX = (y - centerY) / 8;
            const rotateY = (centerX - x) / 8;
            
            profileCard.style.transform = `perspective(1000px) rotateX(${-rotateX}deg) rotateY(${rotateY}deg) translateZ(20px)`;
        });
        
        profileCard.addEventListener('mouseleave', () => {
            profileCard.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateZ(0)';
        });
    }
}

// Smooth Button Interactions
function initializeButtons() {
    const buttons = document.querySelectorAll('.cta-button, .submit-btn, .project-btn');
    
    buttons.forEach(button => {
        button.addEventListener('mouseenter', () => {
            if (!button.disabled) {
                button.style.transform = 'translateY(-3px)';
            }
        });
        
        button.addEventListener('mouseleave', () => {
            if (!button.disabled) {
                button.style.transform = 'translateY(0)';
            }
        });
    });
}

// DOM Content Loaded - Initialize Everything
document.addEventListener('DOMContentLoaded', () => {
    // Initialize all functionalities
    addFormValidation();
    initializeProjectCards();
    initializeProfileCard();
    initializeButtons();
    
    // Start typing effect
    setTimeout(typeEffect, 3000);
    
    // Observe stats section
    const statsSection = document.querySelector('.stats');
    if (statsSection) {
        statsObserver.observe(statsSection);
    }
    
    // Add animation classes to elements
    const animatedElements = document.querySelectorAll(
        '.section-title, .section-subtitle, .about-intro, .project-card, .skill-category, .contact-item, .contact-form-container, .stat-item, .interest-item, .education-card'
    );
    
    animatedElements.forEach((el, index) => {
        el.classList.add('fade-in');
        el.style.transitionDelay = `${index * 0.1}s`;
        observer.observe(el);
    });

    // Initialize reveal animations
    const reveals = document.querySelectorAll('.fade-in');
    reveals.forEach(element => {
        observer.observe(element);
    });

    // Add page loaded class
    setTimeout(() => {
        document.body.classList.add('page-loaded');
    }, 100);

    // Add cursor pointer to interactive elements
    const interactiveElements = document.querySelectorAll('button, a, .interest-item, .stat-item');
    interactiveElements.forEach(el => {
        el.addEventListener('mouseenter', () => {
            el.style.cursor = 'pointer';
        });
    });
});

// Console message for developers
console.log(`
🚀 Portfolio built by Harsh Kumar
📧 Contact: harshbca065@gmail.com
🔗 GitHub: https://github.com/Harsh-gitaccount

Built with:
• Modern HTML5 & CSS3
• Vanilla JavaScript
• Responsive Design
• Performance Optimizations
• Accessibility Features

Thanks for exploring the code! 💻✨
`);

// Error handling and performance monitoring
window.addEventListener('error', (e) => {
    console.warn('Portfolio Error:', e.message);
});

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        // Page is hidden - pause intensive animations
    } else {
        // Page is visible - resume animations
    }
});
// Enhanced 3D Tilt Effect for Interest Items (Hobbies)
function initializeInterestItems() {
    const interestItems = document.querySelectorAll('.interest-item');
    
    interestItems.forEach(item => {
        item.addEventListener('mousemove', (e) => {
            const rect = item.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            // Calculate rotation with smooth range
            const rotateX = ((y - centerY) / centerY) * 15; // Max 15 degrees
            const rotateY = ((centerX - x) / centerX) * 15;
            
            // Apply 3D transform with smooth scaling
            item.style.transform = `
                perspective(1000px) 
                rotateX(${rotateX}deg) 
                rotateY(${rotateY}deg) 
                translateZ(20px) 
                scale(1.05)
            `;
            
            // Dynamic shadow based on tilt
            item.style.boxShadow = `
                ${-rotateY * 2}px ${rotateX * 2}px 25px rgba(99, 102, 241, 0.4),
                0 0 30px rgba(99, 102, 241, 0.2)
            `;
            
            // Subtle color shift
            item.style.filter = `hue-rotate(${rotateY * 2}deg) brightness(1.1)`;
        });
        
        item.addEventListener('mouseleave', () => {
            item.style.transform = `
                perspective(1000px) 
                rotateX(0deg) 
                rotateY(0deg) 
                translateZ(0px) 
                scale(1)
            `;
            item.style.boxShadow = '0 8px 25px rgba(99, 102, 241, 0.2)';
            item.style.filter = 'hue-rotate(0deg) brightness(1)';
        });
    });
}
