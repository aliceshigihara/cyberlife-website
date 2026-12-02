(() => {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const scrollingPage = document.scrollingElement;
    const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
    const easeTime = 145;
    let frame = 0;
    let position = 0;
    let destination = 0;
    let lastScroll = 0;
    let lastTime = 0;

    function stop() {
        cancelAnimationFrame(frame);
        frame = 0;
    }

    function animate(now) {
        if (scrollingPage.scrollTop !== lastScroll) {
            stop();
            return;
        }

        const elapsed = Math.max(1, now - lastTime);
        lastTime = now;
        position += (destination - position) * (1 - Math.exp(-elapsed / easeTime));
        const settled = Math.abs(destination - position) < 0.75;
        window.scrollTo({ top: settled ? destination : position, behavior: 'instant' });
        lastScroll = scrollingPage.scrollTop;
        frame = settled ? 0 : requestAnimationFrame(animate);
    }

    function hasLocalScroll(target) {
        for (let element = target; element && element !== document.body; element = element.parentElement) {
            if (element.scrollHeight > element.clientHeight &&
                /^(auto|scroll)$/.test(getComputedStyle(element).overflowY)) {
                return true;
            }
        }
        return false;
    }

    window.addEventListener('wheel', (event) => {
        const mode = event.deltaMode;
        const { deltaX, deltaY } = event;
        if (reducedMotion.matches || event.defaultPrevented || !event.cancelable ||
            event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
            Math.abs(deltaY) <= Math.abs(deltaX) || hasLocalScroll(event.target)) {
            stop();
            return;
        }

        const pageHeight = scrollingPage.clientHeight;
        const unit = mode === WheelEvent.DOM_DELTA_LINE ? 16
            : mode === WheelEvent.DOM_DELTA_PAGE ? pageHeight : 1;
        const current = scrollingPage.scrollTop;
        if (!frame || current !== lastScroll || (destination - current) * deltaY < 0) {
            position = destination = lastScroll = current;
        }

        const travelLimit = pageHeight * 0.75;
        const minimum = Math.max(0, current - travelLimit);
        const maximum = Math.min(scrollingPage.scrollHeight - pageHeight, current + travelLimit);
        destination = Math.max(minimum, Math.min(maximum, destination + deltaY * unit * 0.72));
        event.preventDefault();
        if (!frame) {
            lastTime = performance.now();
            frame = requestAnimationFrame(animate);
        }
    }, { passive: false });

    window.addEventListener('keydown', (event) => {
        if (scrollKeys.has(event.key)) stop();
    });
    window.addEventListener('pointerdown', stop, { passive: true });
    window.addEventListener('hashchange', stop);
    reducedMotion.addEventListener('change', stop);
})();
