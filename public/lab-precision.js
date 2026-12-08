(() => {
    "use strict";

    const RANGE = 'input[type="range"][id]:not([data-lab-precision="off"])';
    const PANEL = ".controls, .sidebar, .parameter-panel, [data-lab-precision-panel]";
    const excluded = "#timeline, #segment-timeline, .timeline-row *, .segment-control *";
    const visible = (input) => !input.closest('[hidden], [inert], [aria-hidden="true"]')
        && input.getClientRects().length > 0 && getComputedStyle(input).visibility === "visible";
    const usable = (input) => input && input.matches(RANGE) && !input.matches(excluded)
        && !input.matches(":disabled") && visible(input);
    const numberText = (number) => String(Number(number.toPrecision(14)));

    function node(tag, text, properties = {}) {
        const element = Object.assign(document.createElement(tag), properties);
        if (text) element.textContent = text;
        return element;
    }

    function caption(input) {
        if (input.dataset.labPrecisionLabel) return input.dataset.labPrecisionLabel;
        let label = input.labels[0];
        const position = input.closest(".lab-range-steps") || input;
        for (let previous = position.previousElementSibling; !label && previous; previous = previous.previousElementSibling) {
            if (previous.matches("label")) label = previous;
        }
        if (label) {
            const copy = label.cloneNode(true);
            copy.querySelectorAll('output, input, .value, .highlight, [id], [aria-hidden="true"]').forEach((item) => item.remove());
            const trimmed = copy.textContent.replace(/\s+/g, " ").trim();
            if (trimmed) return trimmed;
        }
        return input.getAttribute("aria-label") || input.id;
    }

    function bounds(input) {
        const configured = Number(input.dataset.labPrecisionScale);
        const scale = Number.isFinite(configured) && configured > 0 ? configured : 1;
        const min = Number(input.min || 0) * scale;
        const max = Number(input.max || 100) * scale;
        const step = input.step === "any" ? null : (Number(input.step) > 0 ? Number(input.step) : 1) * scale;
        return { scale, min, max, step, unit: input.dataset.labPrecisionUnit || "" };
    }

    const DIRECT_RANGE = 'input[type="range"][id]:not([step="any"]):not([data-lab-step="off"])';

    function initInlineSteps() {
        // The bounded magnetic-field experiment already has its own, finer classroom toolbar.
        if (document.body.matches(".magnetic-lab") || document.documentElement.hasAttribute("data-lab-steps-ready")) return;
        document.documentElement.setAttribute("data-lab-steps-ready", "");
        const mounted = new WeakSet();

        function mount(input) {
            if (mounted.has(input) || input.closest(".lab-range-steps, label")) return;
            mounted.add(input);
            const name = caption(input);
            const row = node("div", "", { className: "lab-range-steps" });
            const buttons = [-1, 1].map((direction) => {
                const button = node("button", direction < 0 ? "−" : "+", { className: "lab-range-step", type: "button" });
                const label = name + (direction < 0 ? "减少一个步长" : "增加一个步长");
                button.setAttribute("aria-label", label);
                button.setAttribute("aria-controls", input.id);
                button.dataset.labStep = direction < 0 ? "down" : "up";
                button.title = label;
                button.addEventListener("click", () => {
                    if (!input.matches(DIRECT_RANGE) || input.matches(":disabled")) return;
                    const old = input.value;
                    if (direction < 0) input.stepDown();
                    else input.stepUp();
                    if (input.value !== old) {
                        input.dispatchEvent(new Event("input", { bubbles: true }));
                        input.dispatchEvent(new Event("change", { bubbles: true }));
                    }
                    sync();
                });
                return button;
            });
            function sync() {
                const disabled = input.matches(":disabled") || !input.matches(DIRECT_RANGE);
                for (const button of buttons) button.disabled = disabled;
            }
            input.before(row);
            row.append(buttons[0], input, buttons[1]);
            new MutationObserver(sync).observe(input, { attributes: true, attributeFilter: ["disabled", "type", "step", "data-lab-step"] });
            row.addEventListener("focusin", sync);
            sync();
        }

        document.querySelectorAll(DIRECT_RANGE).forEach(mount);
        // Some experiments generate parameter sliders when a new mode is opened.
        new MutationObserver((records) => {
            for (const record of records) for (const added of record.addedNodes) {
                if (!(added instanceof HTMLElement)) continue;
                if (added.matches(DIRECT_RANGE)) mount(added);
                added.querySelectorAll(DIRECT_RANGE).forEach(mount);
            }
        }).observe(document.body, { childList: true, subtree: true });
    }

    function init() {
        initInlineSteps();
        if (document.querySelector(".lab-precision-dialog") || !window.HTMLDialogElement?.prototype.show) return;
        const panels = new Set([...document.querySelectorAll(RANGE)]
            .filter((input) => !input.matches(excluded))
            .map((input) => input.closest(PANEL) || input.closest("main") || input.parentElement));
        if (!panels.size) return;

        // A single non-modal editor lets the teacher see the animation react.
        const dialog = node("dialog", "", { className: "lab-precision-dialog" });
        dialog.setAttribute("aria-label", "参数微调");
        const title = node("div", "", { className: "lab-precision-heading" });
        const close = node("button", "关闭", { type: "button" });
        title.append(node("strong", "参数微调"), close);
        const parameter = node("select");
        const parameterLabel = node("label", "选择参数");
        parameterLabel.append(parameter);
        const field = node("input", "", { type: "text", inputMode: "decimal", autocomplete: "off", spellcheck: false });
        field.setAttribute("aria-label", "参数数值");
        const less = node("button", "−", { type: "button" });
        const more = node("button", "+", { type: "button" });
        less.setAttribute("aria-label", "减一个步长");
        more.setAttribute("aria-label", "加一个步长");
        const apply = node("button", "应用", { type: "submit" });
        const edit = node("div", "", { className: "lab-precision-edit" });
        edit.append(less, field, more, apply);
        const form = node("form");
        form.append(edit);
        const hint = node("p", "", { id: "lab-precision-hint", className: "lab-precision-hint" });
        field.setAttribute("aria-describedby", hint.id);
        const notice = node("p", "", { className: "lab-precision-notice" });
        notice.setAttribute("role", "status");
        dialog.append(title, parameterLabel, form, hint, notice);
        document.body.append(dialog);

        let panel, opener, source, dirty = false, writing = false;
        const last = new WeakMap();
        const current = () => [...panel.querySelectorAll(RANGE)].filter((input) => usable(input)
            && (input.closest(PANEL) || input.closest("main") || input.parentElement) === panel);
        function present(message = "", keepDraft = false) {
            const active = usable(source);
            for (const control of [parameter, less, field, more, apply]) control.disabled = !active;
            if (!active) {
                field.value = "";
                hint.textContent = "当前没有可调整的参数。可先切换演示模式。";
                notice.textContent = "";
                return;
            }
            const { scale, min, max, step, unit } = bounds(source);
            const currentValue = source.valueAsNumber * scale;
            // Some mobile decimal keypads omit the minus sign.
            field.inputMode = min < 0 ? "text" : "decimal";
            if (!keepDraft) {
                field.value = numberText(currentValue);
                field.removeAttribute("aria-invalid");
                dirty = false;
            }
            const suffix = unit ? " " + unit : "";
            hint.textContent = `${numberText(min)} 至 ${numberText(max)}${suffix}${step === null ? "" : "，步长 " + numberText(step) + suffix}`;
            less.disabled = step === null || currentValue <= min + (step || 1) * 1e-8;
            more.disabled = step === null || currentValue + (step || 1) > max + (step || 1) * 1e-8;
            notice.textContent = message;
        }
        function choose({ keepDraft = false } = {}) {
            const ranges = current();
            const old = source;
            const preferred = ranges.includes(source) ? source : last.get(panel);
            source = ranges.includes(preferred) ? preferred : ranges[0];
            const ids = JSON.stringify(ranges.map((input) => input.id));
            if (parameter.dataset.options !== ids) {
                parameter.replaceChildren(...ranges.map((input) => node("option", caption(input), { value: input.id })));
                parameter.dataset.options = ids;
            }
            if (source) parameter.value = source.id;
            present("", keepDraft && old === source);
        }
        function publish(old) {
            if (source.value === old) return;
            writing = true;
            try {
                source.dispatchEvent(new Event("input", { bubbles: true }));
                source.dispatchEvent(new Event("change", { bubbles: true }));
            } finally { writing = false; }
        }
        function nudge(direction) {
            if (!usable(source)) { choose(); return; }
            const old = source.value;
            if (direction > 0) source.stepUp();
            else source.stepDown();
            publish(old);
            present();
        }
        parameter.addEventListener("change", () => {
            source = document.getElementById(parameter.value);
            if (source) last.set(panel, source);
            present();
        });
        field.addEventListener("input", () => {
            dirty = true;
            field.removeAttribute("aria-invalid");
            notice.textContent = "";
        });
        less.addEventListener("click", () => nudge(-1));
        more.addEventListener("click", () => nudge(1));
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            if (!usable(source)) { choose(); return; }
            const raw = field.value.trim().replace(/[−－]/g, "-").replace(/[，,]/g, ".");
            const value = Number(raw);
            const { scale, min, max, step } = bounds(source);
            const epsilon = (step || 1) * 1e-8;
            if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) || !Number.isFinite(value) || value < min - epsilon || value > max + epsilon) {
                field.setAttribute("aria-invalid", "true");
                notice.textContent = `请输入 ${numberText(min)} 至 ${numberText(max)} 之间的数值。`;
                field.focus();
                return;
            }
            const old = source.value;
            source.valueAsNumber = Number(numberText(value / scale));
            publish(old);
            const applied = source.valueAsNumber * scale;
            present(Math.abs(applied - value) > epsilon
                ? `已按可用步长调至 ${numberText(applied)}。` : `已应用 ${numberText(applied)}。`);
        });
        function dismiss() {
            dialog.close();
            opener?.focus({ preventScroll: true });
        }
        close.addEventListener("click", dismiss);
        dialog.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                dismiss();
            }
        });
        const refresh = (event) => {
            if (dialog.contains(event.target) || writing) return;
            const input = event.target;
            if (input.matches?.(RANGE) && usable(input)) {
                const group = input.closest(PANEL) || input.closest("main") || input.parentElement;
                last.set(group, input);
                if (dialog.open && group === panel && !dirty) source = input;
            }
            if (dialog.open) choose({ keepDraft: dirty });
        };
        document.addEventListener("input", refresh);
        document.addEventListener("change", refresh);
        document.addEventListener("click", refresh);
        for (const group of panels) {
            const row = node("div", "", { className: "lab-precision-entry" });
            const trigger = node("button", "参数微调", { type: "button", className: "lab-precision-trigger" });
            trigger.setAttribute("aria-haspopup", "dialog");
            row.append(trigger);
            const heading = group.querySelector(":scope > h1, :scope > h2, :scope > .panel-heading");
            const anchor = group.querySelector("[data-lab-precision-anchor]");
            if (anchor) anchor.append(row);
            else if (heading) heading.after(row);
            else group.prepend(row);
            trigger.addEventListener("click", () => {
                if (dialog.open && opener === trigger) { dismiss(); return; }
                const reopening = dialog.open;
                opener = trigger;
                panel = group;
                source = last.get(panel);
                parameter.dataset.options = "";
                choose();
                if (!reopening) dialog.show();
                (parameter.disabled ? close : parameter).focus({ preventScroll: true });
            });
        }
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
    else init();
})();
