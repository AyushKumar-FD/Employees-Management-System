import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Not every page has every animated class (e.g. .meter-bar-fill), so missing targets are expected
gsap.config({ nullTargetWarn: false });

export default function useGsapScrollAnimations(scopeRef, dependencyKey) {
  useEffect(() => {
    const scopeEl = scopeRef?.current;
    if (!scopeEl) return;

    const ctx = gsap.context(() => {
      // 1. GSAP CSS & Entrance for Navbar + Sidebar
      gsap.fromTo(
        ".gsap-navbar",
        { y: -12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, ease: "power2.out", clearProps: "transform,opacity" }
      );

      gsap.fromTo(
        ".gsap-sidebar-item",
        { x: -16, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.45, stagger: 0.035, ease: "power2.out", clearProps: "transform,opacity" }
      );

      // 2. Hero Header Entrance
      gsap.fromTo(
        ".gsap-hero",
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: "power3.out", clearProps: "transform,opacity" }
      );

      // 3. Regular Continuous KPI Meter Bar Breathing Animation
      gsap.fromTo(
        ".meter-bar-fill",
        { scaleY: 0.25, transformOrigin: "bottom center" },
        {
          scaleY: 1,
          duration: 0.85,
          stagger: 0.1,
          ease: "power3.out",
          onComplete: () => {
            gsap.to(".meter-bar-fill", {
              scaleY: 0.88,
              transformOrigin: "bottom center",
              duration: 1.35,
              repeat: -1,
              yoyo: true,
              stagger: 0.2,
              ease: "sine.inOut",
            });
          },
        }
      );

      // 4. Stagger Items (Table rows / Summary cards / Detail boxes)
      gsap.fromTo(
        ".gsap-stagger",
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.04, ease: "power2.out", clearProps: "transform,opacity" }
      );

      // 5. GSAP ScrollTrigger Card Reveals across all pages
      gsap.utils.toArray(".gsap-scroll-card").forEach((card) => {
        gsap.fromTo(
          card,
          { y: 26, opacity: 0, scale: 0.985 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.62,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: card,
              start: "top 92%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });

      // 6. GSAP ScrollTrigger Scrub Parallax
      gsap.utils.toArray(".gsap-parallax-card").forEach((el) => {
        gsap.to(el, {
          y: -6,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            end: "bottom 15%",
            scrub: 0.6,
          },
        });
      });

      ScrollTrigger.refresh();
    }, scopeRef);

    // 7. Interactive Button Inner Circle Hover Ripple (Text always stays visible on top)
    const handlePointerEnter = (e) => {
      const btn = e.target.closest(".btn, .seg-tab, .mode-chip, .sidebar-link");
      if (!btn || btn.contains(e.relatedTarget)) return;

      let circle = btn.querySelector(".btn-theme-circle");
      if (!circle) {
        circle = document.createElement("span");
        circle.className = "btn-theme-circle";
        btn.prepend(circle);
      }

      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const maxDim = Math.max(rect.width, rect.height) * 2.5;

      gsap.killTweensOf(circle);
      gsap.set(circle, {
        left: x,
        top: y,
        width: maxDim,
        height: maxDim,
        xPercent: -50,
        yPercent: -50,
        scale: 0,
        opacity: 1,
      });

      gsap.to(circle, {
        scale: 1,
        duration: 0.42,
        ease: "power2.out",
      });
    };

    const handlePointerLeave = (e) => {
      const btn = e.target.closest(".btn, .seg-tab, .mode-chip, .sidebar-link");
      if (!btn || btn.contains(e.relatedTarget)) return;
      const circle = btn.querySelector(".btn-theme-circle");
      if (!circle) return;

      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      gsap.killTweensOf(circle);
      gsap.to(circle, {
        left: x,
        top: y,
        scale: 0,
        opacity: 0,
        duration: 0.32,
        ease: "power2.in",
      });
    };

    // 8. Every button: a soft spotlight follows the cursor (position read by CSS)
    const handleGlowMove = (e) => {
      const btn = e.target.closest(".btn, .ef-btn");
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      btn.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      btn.style.setProperty("--my", `${e.clientY - rect.top}px`);
    };

    scopeEl.addEventListener("mouseover", handlePointerEnter);
    scopeEl.addEventListener("mouseout", handlePointerLeave);
    scopeEl.addEventListener("mousemove", handleGlowMove);

    // 9. Spring hover/press on every button that Motion isn't already driving, plus animated icons
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const SPRING_SEL = ".btn:not(.btn-motion), .ef-btn:not(.btn-motion)";
    const ICON_HOST_SEL = ".sidebar-link, .emp-icon-btn, .ef-close, .navbar-menu-btn, .btn, .ef-btn";
    const isDisabled = (el) => el.disabled || el.getAttribute("aria-disabled") === "true";
    const springTo = (el, scale, duration = 0.3) =>
      gsap.to(el, { scale, duration, ease: "back.out(2.2)", overwrite: "auto" });

    const onSpringOver = (e) => {
      const btn = e.target.closest(SPRING_SEL);
      if (!btn || btn.contains(e.relatedTarget) || isDisabled(btn)) return;
      springTo(btn, 1.04);
    };
    const onSpringOut = (e) => {
      const btn = e.target.closest(SPRING_SEL);
      if (!btn || btn.contains(e.relatedTarget)) return;
      springTo(btn, 1);
      // let go of the magnetic pull with an elastic snap-back
      gsap.to(btn, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.4)", overwrite: "auto" });
    };

    // Magnetic buttons: the button leans toward the cursor.
    // overwrite "auto" (not true) so x/y only replace each other and never kill the scale spring above.
    const MAGNET_STRENGTH = 0.3;
    const clampPull = gsap.utils.clamp(-10, 10);
    const onMagnetMove = (e) => {
      const btn = e.target.closest(SPRING_SEL);
      if (!btn || isDisabled(btn)) return;
      const rect = btn.getBoundingClientRect();
      // rect includes the current pull, so measure from the button's resting position
      const left = rect.left - gsap.getProperty(btn, "x");
      const top = rect.top - gsap.getProperty(btn, "y");
      const x = gsap.utils.mapRange(left, left + rect.width, -rect.width / 2, rect.width / 2, e.clientX);
      const y = gsap.utils.mapRange(top, top + rect.height, -rect.height / 2, rect.height / 2, e.clientY);
      gsap.to(btn, {
        x: clampPull(x * MAGNET_STRENGTH),
        y: clampPull(y * MAGNET_STRENGTH),
        duration: 0.4,
        ease: "power2.out",
        overwrite: "auto",
      });
    };
    const onPressDown = (e) => {
      const btn = e.target.closest(SPRING_SEL);
      if (!btn || isDisabled(btn)) return;
      springTo(btn, 0.94, 0.15);
    };
    const onPressUp = (e) => {
      const btn = e.target.closest(SPRING_SEL);
      if (!btn || isDisabled(btn)) return;
      springTo(btn, btn.matches(":hover") ? 1.04 : 1, 0.3);
    };

    // Icon animations: each icon type gets its own little motion (set data-icon="eye|edit|trash" to choose)
    const animateIcon = (icon, type) => {
      gsap.killTweensOf(icon);
      gsap.set(icon, { transformOrigin: "50% 50%" });
      switch (type) {
        case "eye":
          return gsap.timeline().to(icon, { scaleY: 0.1, duration: 0.1 }).to(icon, { scaleY: 1, duration: 0.3, ease: "back.out(3)" });
        case "edit":
          return gsap
            .timeline()
            .to(icon, { rotate: -25, x: -2, duration: 0.12 })
            .to(icon, { rotate: 15, x: 2, duration: 0.14 })
            .to(icon, { rotate: 0, x: 0, duration: 0.35, ease: "elastic.out(1, 0.4)" });
        case "trash":
          return gsap
            .timeline()
            .to(icon, { rotate: -14, duration: 0.08 })
            .to(icon, { rotate: 14, duration: 0.1 })
            .to(icon, { rotate: -8, duration: 0.1 })
            .to(icon, { rotate: 0, duration: 0.15 });
        case "close":
          return gsap.fromTo(icon, { rotate: 0 }, { rotate: 180, duration: 0.45, ease: "back.out(2)" });
        default:
          return gsap
            .timeline()
            .to(icon, { y: -3, scale: 1.2, rotate: -8, duration: 0.14, ease: "power2.out" })
            .to(icon, { y: 0, scale: 1, rotate: 0, duration: 0.5, ease: "elastic.out(1, 0.45)" });
      }
    };
    const onIconOver = (e) => {
      const host = e.target.closest(ICON_HOST_SEL);
      if (!host || host.contains(e.relatedTarget) || isDisabled(host)) return;
      const icon = host.querySelector("svg:not(.au-icon *)"); // Animate UI icons animate themselves
      if (!icon) return;
      const type = host.dataset.icon || (host.matches(".ef-close") ? "close" : "default");
      animateIcon(icon, type);
    };

    if (!reduceMotion) {
      scopeEl.addEventListener("mouseover", onSpringOver);
      scopeEl.addEventListener("mouseout", onSpringOut);
      scopeEl.addEventListener("mousemove", onMagnetMove);
      scopeEl.addEventListener("pointerdown", onPressDown);
      scopeEl.addEventListener("pointerup", onPressUp);
      scopeEl.addEventListener("mouseover", onIconOver);

      // Sidebar icons pop in, and the notification bell rings every few seconds
      ctx.add(() => {
        gsap.fromTo(
          ".sb-icon",
          { scale: 0, rotate: -90, opacity: 0 },
          { scale: 1, rotate: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: "back.out(2.4)", clearProps: "transform,opacity" }
        );
        gsap.set(".sb-bell", { transformOrigin: "50% 10%" });
        gsap
          .timeline({ repeat: -1, repeatDelay: 4, delay: 1.5 })
          .to(".sb-bell", { rotate: 16, duration: 0.1 })
          .to(".sb-bell", { rotate: -14, duration: 0.12 })
          .to(".sb-bell", { rotate: 9, duration: 0.1 })
          .to(".sb-bell", { rotate: -5, duration: 0.1 })
          .to(".sb-bell", { rotate: 0, duration: 0.12 });
      });
    }

    return () => {
      ctx.revert();
      scopeEl.removeEventListener("mouseover", handlePointerEnter);
      scopeEl.removeEventListener("mouseout", handlePointerLeave);
      scopeEl.removeEventListener("mousemove", handleGlowMove);
      scopeEl.removeEventListener("mouseover", onSpringOver);
      scopeEl.removeEventListener("mouseout", onSpringOut);
      scopeEl.removeEventListener("mousemove", onMagnetMove);
      scopeEl.removeEventListener("pointerdown", onPressDown);
      scopeEl.removeEventListener("pointerup", onPressUp);
      scopeEl.removeEventListener("mouseover", onIconOver);
    };
  }, [scopeRef, dependencyKey]);
}
