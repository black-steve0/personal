
/* ============================================================
   hoverable world map
   - loads a local .svg file and a local .json config, both same-origin
   - colors each country from the json, everything else falls back
     to a neutral theme color
   - hovering a country shows its name in a small tag that follows
     the cursor
   - no controls, no key/legend, nothing to configure on the page
   ============================================================ */
(function initWorldMap() {
    const container = document.getElementById("worldMap");
    const tooltip = document.getElementById("mapTooltip");
    if (!container || !tooltip) return;

    // ---- adjust these two paths to wherever you saved the files ----
    const SVG_URL = "img/map.svg";
    const CONFIG_URL = "json/map.json";
    // ------------------------------------------------------------------

    // fallback fill for any country not listed in the json
    const DEFAULT_COLOR = "#1c2024";

    // ids in the svg that aren't actually countries (background, sea,
    // the root group, etc). add to this if your file has others.
    const IGNORE_IDS = new Set(["Earth", "World", "Ocean", "Sea", "Background"]);

    Promise.all([
        fetch(SVG_URL).then((r) => {
            if (!r.ok) throw new Error("couldn't load " + SVG_URL);
            return r.text();
        }),
        fetch(CONFIG_URL)
            .then((r) => (r.ok ? r.json() : {}))
            .catch(() => ({})),
    ])
        .then(([svgMarkup, config]) => {
            container.insertAdjacentHTML("afterbegin", svgMarkup);
            const svg = container.querySelector("svg");
            if (!svg) return;

            svg.removeAttribute('width');
            svg.removeAttribute('height');

            svg.setAttribute('viewBox', '0 0 1019.6727 665.96301');
            svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

            svg.style.width = '100%';
            svg.style.height = 'auto';
            svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

            // every direct country shape: elements with an id that
            // aren't in the ignore list. works whether your svg uses
            // <path id="US"> or <g id="US"><path/><path/></g>.
            const countries = Array.from(svg.querySelectorAll("[id]")).filter(
                (el) => el.id && !IGNORE_IDS.has(el.id)
            );

            countries.forEach((el) => {
                const entry = config[el.id];
                console.log(config[el.id])
                const color = (el.id && entry) || DEFAULT_COLOR;
                paintElement(el, color);

                console.log(el)

                const name =
                    (el.getAttribute('title')) ||
                    el.getAttribute("data-name") ||
                    (el.querySelector("title") && el.querySelector("title").textContent) ||
                    el.id;

                el.addEventListener("mouseenter", () => {
                    el.classList.add("is-hovered");
                    tooltip.textContent = name;
                    tooltip.classList.add("is-visible");
                });
                el.addEventListener("mouseleave", () => {
                    el.classList.remove("is-hovered");
                    tooltip.classList.remove("is-visible");
                });
            });

            container.addEventListener("mousemove", (e) => {
                const rect = container.getBoundingClientRect();
                tooltip.style.transform = `translate(${e.clientX - rect.left + 14}px, ${
                    e.clientY - rect.top + 14
                }px)`;
            });
        })
        .catch((err) => {
            console.error("world map failed to load:", err);
        });

    // sets fill via inline style so it wins over any fill baked into
    // the svg file itself, on both the element and any paths inside it
    function paintElement(el, color) {
        el.style.fill = color;
        el.querySelectorAll("path").forEach((p) => {
            p.style.fill = color;
        });
    }
})();