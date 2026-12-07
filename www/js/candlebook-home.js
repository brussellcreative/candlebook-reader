/**
 * Candlebook front screen for Candlebook Reader (GPL-3.0, part of the Candlebook fork of Kiwix JS PWA).
 * Shows a friendly "bookshelf": one button to open the drive, the books found on it with plain names,
 * and the Candlebook guides built into the app (they work with no drive and no internet).
 * It drives the reader's own controls (#archiveFilesLegacy, #archiveList), so the reader code stays upstream.
 */
(function () {
    'use strict';

    // Plain names for the library files on Candlebook drives (matched on the start of the file name)
    var BOOKS = [
        ['wikipedia_en_medicine', 'Medical encyclopedia', 'Diseases, injuries, medicines and first aid', '#DC2626', 'M'],
        ['diy.stackexchange', 'Home repair', 'Questions and answers on wiring, plumbing and fixing things', '#F97316', 'H'],
        ['mechanics.stackexchange', 'Car repair', 'Questions and answers on cars and engines', '#F97316', 'C'],
        ['outdoors.stackexchange', 'Outdoors and survival', 'Camping, hiking, survival skills', '#16A34A', 'O'],
        ['zimgit-water', 'Water treatment', 'Making water safe to drink', '#0284C7', 'W'],
        ['appropedia', 'Appropedia', 'Low-cost, do-it-yourself solutions: water, energy, shelter', '#16A34A', 'A'],
        ['wikipedia_en_all', 'Wikipedia', 'Articles on almost anything', '#14202B', 'W'],
        ['gardening.stackexchange', 'Gardening', 'Growing food and plants', '#16A34A', 'G'],
        ['cooking.stackexchange', 'Cooking', 'Cooking and food storage questions', '#F97316', 'C'],
        ['electronics.stackexchange', 'Electronics', 'Circuits, batteries, solar and repair', '#7C3AED', 'E'],
        ['ham.stackexchange', 'Ham radio', 'Amateur radio and emergency communication', '#7C3AED', 'R'],
        ['sustainability.stackexchange', 'Sustainable living', 'Saving energy, water and resources', '#16A34A', 'S'],
        ['wikipedia_en_chemistry', 'Chemistry', 'Chemistry articles in full', '#0284C7', 'C'],
        ['wikibooks', 'Textbooks', 'Free textbooks and manuals (Wikibooks)', '#14202B', 'T'],
        ['wiktionary', 'Dictionary', 'Word meanings and spelling (Wiktionary)', '#14202B', 'D'],
        ['wikivoyage', 'Travel guides', 'Places, routes and travel (Wikivoyage)', '#0284C7', 'V'],
        ['openstreetmap-wiki', 'OpenStreetMap help', 'How the map data works', '#56606A', 'O']
    ];
    var GUIDES = [
        ['someone-hurt.html', 'Someone is hurt', 'CPR, bleeding, cold injuries', true],
        ['power-outage.html', 'Power is out', 'The first 72 hours', true],
        ['water.html', 'Need safe water', 'Boil and bleach table', true],
        ['earthquake.html', 'Earthquake', 'Drop, Cover, Hold On; after the shaking', false],
        ['flood.html', 'Flood', "Turn around, don't drown", false],
        ['wildfire-evacuation.html', 'Wildfire evacuation', 'Be ready, be set, go now', false],
        ['heat-and-smoke.html', 'Heat and smoke', 'Heat stroke signs, clean room, masks', false],
        ['winter-storm.html', 'Winter storm', 'Staying warm, frozen pipes', false],
        ['car-wont-start.html', "Car won't start", 'Jump-start step by step', false],
        ['pets.html', 'Pets', 'Pet go-kit and plan', false],
        ['family-plan.html', 'Family plan', 'Fill in and print', false]
    ];

    var isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var root, shelf, viewer, frame;

    function esc (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    function describe (file) {
        for (var i = 0; i < BOOKS.length; i++) {
            if (file.indexOf(BOOKS[i][0]) === 0) return { order: i, name: BOOKS[i][1], text: BOOKS[i][2], color: BOOKS[i][3], letter: BOOKS[i][4] };
        }
        var plain = file.replace(/\.zim\w*$/i, '').replace(/_\d{4}-\d{2}$/, '').replace(/[_.-]+/g, ' ');
        return { order: 99, name: plain.charAt(0).toUpperCase() + plain.slice(1), text: 'Library file', color: '#56606A', letter: plain.charAt(0).toUpperCase() };
    }

    function archives () {
        var list = document.getElementById('archiveList');
        if (!list) return [];
        return Array.prototype.map.call(list.options, function (o) { return o.value; }).filter(function (v) { return /\.zim(aa)?$/i.test(v); });
    }

    function render () {
        if (!shelf) return;
        var files = archives();
        // After an iPhone relaunch the reader remembers the list but not the files: ask for the drive again
        if (files.length && window.candlebook && !window.candlebook.hasFiles()) files = [];
        var h = '';
        if (!files.length) {
            var installed = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
            h += '<section class="cbh-open"><h2>Your Candlebook drive</h2>' +
                '<p class="cbh-intro">Read your Candlebook drive here, even with no internet. The safety guides below are always here, with or without the drive.</p>' +
                (!installed && /Android|iPhone|iPad|iPod/.test(navigator.userAgent) ? '<p class="cbh-tip"><b>Tip:</b> save this to your home screen so it works offline. <a href="/open/" target="_blank" rel="noopener">How?</a></p>' : '') +
                '<button class="cbh-big" id="cbhOpen">Open my Candlebook drive</button>' +
                '<ol class="cbh-steps">' +
                '<li>Plug in your Candlebook drive' + (isApple ? ' (USB-C, or with an adapter)' : '') + '.</li>' +
                '<li>Tap the button above. Go to the drive, then open the <b>library</b> folder.</li>' +
                (isApple ? '<li>Tap <b>Select</b> (top right), then <b>Select All</b>, then <b>Open</b>.</li>'
                         : '<li>Select all the files in it (Ctrl+A or Cmd+A), then <b>Open</b>.</li>') +
                '</ol>' +
                (isApple ? '<p class="cbh-note">iPhones forget the drive when the app closes, so you will do this once each time you open Candlebook.</p>' : '') +
                '</section>';
        } else {
            var books = files.map(function (f) { var d = describe(f); d.file = f; return d; })
                .sort(function (a, b) { return a.order - b.order || a.name.localeCompare(b.name); });
            h += '<section class="cbh-search"><input id="cbhQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="Search all books and guides" aria-label="Search all books and guides">' +
                '<div id="cbhResults" aria-live="polite"></div></section>';
            h += '<section id="cbhShelfBooks"><div class="cbh-row"><h2>Your books</h2><button class="cbh-link" id="cbhOpen">Choose again</button></div>' +
                '<p class="cbh-note">Tap a book to open it, then use the search box at the top to look inside it.</p><div class="cbh-books">';
            books.forEach(function (b) {
                h += '<button class="cbh-book" data-file="' + esc(b.file) + '"><span class="cbh-ic" style="background:' + b.color + '">' + esc(b.letter) + '</span>' +
                    '<span><b>' + esc(b.name) + '</b><small>' + esc(b.text) + '</small></span></button>';
            });
            h += '</div></section>';
        }
        h += '<section><h2>Guides and checklists</h2><p class="cbh-note">Built into this app. They work with no drive and no internet.</p><div class="cbh-guides">';
        GUIDES.forEach(function (g) {
            h += '<button class="cbh-guide' + (g[3] ? ' cbh-urgent' : '') + '" data-guide="' + g[0] + '"><b>' + esc(g[1]) + '</b><small>' + esc(g[2]) + '</small></button>';
        });
        h += '</div></section>' +
            '<p class="cbh-foot">General information, not professional medical, legal or electrical advice. If you can reach 911, call them first.<br>' +
            'Candlebook Reader is free, open-source software based on Kiwix JS (GPL-3.0).</p>';
        shelf.innerHTML = h;
        var q = document.getElementById('cbhQ');
        if (q) {
            q.value = lastQuery;
            q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { runSearch(q.value); }, 350); });
            q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(timer); runSearch(q.value); q.blur(); } });
            if (lastQuery) runSearch(lastQuery);
        }
    }

    // ---- Search across every book (titles) and the built-in guides ----
    var timer = null, lastQuery = '', searchSeq = 0;
    var GUIDE_WORDS = {
        'someone-hurt.html': 'cpr bleeding tourniquet frostbite hypothermia burn choking injury hurt first aid wound',
        'power-outage.html': 'power outage blackout generator electricity fridge freezer food carbon monoxide',
        'water.html': 'water bleach boil purify drinking disinfect',
        'earthquake.html': 'earthquake quake shaking aftershock tsunami gas',
        'flood.html': 'flood flooding floodwater mold',
        'wildfire-evacuation.html': 'wildfire fire evacuation evacuate smoke',
        'heat-and-smoke.html': 'heat heatstroke stroke exhaustion smoke mask n95 air filter fan',
        'winter-storm.html': 'winter storm ice snow cold frozen pipes',
        'car-wont-start.html': 'car battery jump start engine vehicle',
        'pets.html': 'pet pets dog cat animal',
        'family-plan.html': 'family plan contact meeting phone kids'
    };
    function runSearch (query) {
        lastQuery = query = String(query || '').trim();
        var out = document.getElementById('cbhResults');
        var books = document.getElementById('cbhShelfBooks');
        if (!out) return;
        var seq = ++searchSeq;
        if (query.length < 2) { out.innerHTML = ''; if (books) books.style.display = ''; return; }
        if (books) books.style.display = 'none';
        var words = query.toLowerCase().split(/\s+/);
        var guideHits = GUIDES.filter(function (g) {
            var hay = (g[1] + ' ' + g[2] + ' ' + (GUIDE_WORDS[g[0]] || '')).toLowerCase();
            return words.some(function (w) { return w.length > 2 && hay.indexOf(w) !== -1; });
        });
        var html = '';
        if (guideHits.length) {
            html += '<div class="cbh-group"><h3>Our guides</h3>' + guideHits.map(function (g) {
                return '<button class="cbh-hit cbh-hit-guide" data-guide="' + g[0] + '"><b>' + esc(g[1]) + '</b><small>' + esc(g[2]) + '</small></button>';
            }).join('') + '</div>';
        }
        html += '<div id="cbhBookHits"><p class="cbh-note"><span class="cbh-spin"></span>Searching your books…</p></div>';
        out.innerHTML = html;
        if (!window.candlebook) return;
        // Titles usually start with a capital letter; search the way people type and the way titles are written
        var prefix = query.charAt(0).toUpperCase() + query.slice(1);
        var groups = {}, found = 0;
        var draw = function (done) {
            if (seq !== searchSeq) return;
            var el = document.getElementById('cbhBookHits');
            if (!el) return;
            var names = Object.keys(groups).filter(function (n) { return groups[n].length; })
                .sort(function (a, b) { return describe(a).order - describe(b).order; });
            var h = names.map(function (n) {
                var d = describe(n);
                return '<div class="cbh-group"><h3><span class="cbh-dot" style="background:' + d.color + '"></span>' + esc(d.name) + '</h3>' +
                    groups[n].map(function (r) {
                        return '<button class="cbh-hit" data-book="' + esc(n) + '" data-id="' + esc(r.id) + '"><b>' + esc(r.title) + '</b></button>';
                    }).join('') + '</div>';
            }).join('');
            if (!done) h += '<p class="cbh-note"><span class="cbh-spin"></span>Still searching…</p>';
            else if (!found && !guideHits.length) h = '<p class="cbh-note">Nothing found for “' + esc(query) + '”. Try one simple word, like “battery” or “burn”. Search matches the start of article titles.</p>';
            else if (!found) h = '<p class="cbh-note">No book titles start with “' + esc(query) + '”. Try a shorter word.</p>';
            el.innerHTML = h;
        };
        window.candlebook.searchAll(prefix, 6, function (name, results) {
            groups[name] = results; found += results.length; draw(false);
        }).then(function () { draw(true); });
    }

    function openDrive () {
        var input = document.getElementById('archiveFilesLegacy');
        if (!input) return;
        input.setAttribute('multiple', '');
        input.click();
    }

    function openBook (file) {
        var list = document.getElementById('archiveList');
        if (!list) return;
        list.value = file;
        list.dispatchEvent(new Event('change', { bubbles: true }));
        hide();
    }

    function openGuide (page) {
        frame.src = 'candlebook/guides/' + page;
        viewer.style.display = 'flex';
        shelf.style.display = 'none';
    }

    function closeGuide () {
        viewer.style.display = 'none';
        frame.src = 'about:blank';
        shelf.style.display = '';
    }

    function show () {
        render();
        closeGuide();
        root.style.display = 'flex';
        // The reader's own first-run box sits underneath: close it, the front screen covers its job
        var closeBtn = document.getElementById('mymodalCloseBtn');
        var modal = document.getElementById('myModal');
        if (closeBtn && modal && modal.classList.contains('show')) closeBtn.click();
    }

    function hide () { root.style.display = 'none'; }

    function build () {
        root = document.createElement('div');
        root.id = 'cbHome';
        root.innerHTML =
            '<header class="cbh-top"><img src="img/icons/candlebook.svg" alt="" width="34" height="34">' +
            '<span><b>Candlebook</b><small>The Outage Handbook</small></span><span class="cbh-sp"></span>' +
            '<button class="cbh-close" id="cbhClose" title="Go to the reader">Reader</button></header>' +
            '<div class="cbh-body" id="cbhShelf"></div>' +
            '<div class="cbh-viewer" id="cbhViewer"><div class="cbh-vbar"><button class="cbh-back" id="cbhBack">&larr; Back</button>' +
            '<button class="cbh-print" id="cbhPrint">Print</button></div><iframe id="cbhFrame" title="Guide"></iframe></div>';
        document.body.appendChild(root);
        shelf = document.getElementById('cbhShelf');
        viewer = document.getElementById('cbhViewer');
        frame = document.getElementById('cbhFrame');

        root.addEventListener('click', function (e) {
            var t = e.target.closest('button');
            if (!t) return;
            if (t.id === 'cbhOpen') openDrive();
            else if (t.id === 'cbhClose') hide();
            else if (t.id === 'cbhBack') closeGuide();
            else if (t.id === 'cbhPrint') { try { frame.contentWindow.print(); } catch (err) { /* printing unavailable */ } }
            else if (t.dataset.book && t.dataset.id) { hide(); window.candlebook.open(t.dataset.book, t.dataset.id); }
            else if (t.dataset.file) openBook(t.dataset.file);
            else if (t.dataset.guide) openGuide(t.dataset.guide);
        });

        // A "Books" button in the reader's toolbar brings the front screen back
        var home = document.getElementById('btnHome');
        if (home && home.parentNode) {
            var btn = document.createElement('a');
            btn.className = 'btn btn-primary';
            btn.id = 'btnCandleBooks';
            btn.title = 'Candlebook books and guides';
            btn.textContent = 'Books';
            btn.style.fontWeight = '700';
            btn.addEventListener('click', show);
            home.parentNode.insertBefore(btn, home.nextSibling);
        }

        // Re-draw the shelf whenever the reader's list of archives changes (e.g. after picking files)
        var list = document.getElementById('archiveList');
        if (list && window.MutationObserver) {
            new MutationObserver(function () { if (root.style.display !== 'none' && viewer.style.display !== 'flex') render(); })
                .observe(list, { childList: true });
        }
        // The reader's own welcome box (first run and after updates) repeats what the front screen says: close it when it appears
        var modal = document.getElementById('myModal');
        if (modal && window.MutationObserver) {
            new MutationObserver(function () {
                if (modal.classList.contains('show') && /important information/i.test(modal.textContent)) {
                    var c = document.getElementById('mymodalCloseBtn');
                    if (c) setTimeout(function () { c.click(); }, 50);
                }
            }).observe(modal, { attributes: true, attributeFilter: ['class'] });
        }
        show();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(build, 300); });
    else setTimeout(build, 300);
})();
