const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { before, after, test } = require('node:test');
const { chromium } = require('playwright');

const ROOT_DIR = path.join(__dirname, '..');
const theme = fs.readFileSync(process.env.OBSIDIAN_STYLESHEET || path.join(ROOT_DIR, 'obsidian.css'), 'utf8');

const upstreamStyles = `
  html, body { margin: 0; padding: 0; font-size: 16px; }
  .hide { display: none !important; }
  .flex { display: flex; }
  .align-items-center { align-items: center; }
  .justify-content-center { justify-content: center; }
  .flex-grow { flex-grow: 1; }
  .padded-left { padding-left: 3.3%; }
  .padded-right { padding-right: 3.3%; }

  /* Upstream card.scss & indicators.scss defaults */
  .itemsContainer { display: flex; }
  .card { position: relative; width: 180px; flex-shrink: 0; contain: layout style paint; }
  .cardBox { margin: 0.6em; padding: 0; position: relative; }
  .cardScalable { position: relative; }
  .cardPadder-portrait, .cardPadder-overflowPortrait { padding-bottom: 150%; position: relative; }
  .cardContent, .cardImageContainer { position: absolute; inset: 0; background-size: cover; background-position: center center; }
  .cardOverlayContainer { position: absolute; inset: 0; opacity: 0; }
  .cardIndicators { position: absolute; top: 0.225em; right: 0.225em; display: flex; align-items: center; z-index: 2; }
  [dir="rtl"] .cardIndicators { right: auto; left: 0.225em; }
  .indicator { border-radius: 100em; display: flex; align-items: center; justify-content: center; width: 2em; height: 2em; }
  .indicator + .indicator { margin-left: 0.25em; }
  [dir="rtl"] .indicator + .indicator { margin-left: 0; margin-right: 0.25em; }
  .mediaSourceIndicator { display: flex; position: absolute; align-items: center; justify-content: center; top: 0.3em; left: 0.3em; width: 2em; height: 2em; border-radius: 50%; color: #fff; background: rgb(51, 136, 204); z-index: 2; }
  .innerCardFooter { position: absolute; bottom: 0; left: 0; right: 0; z-index: 2; }
  .itemProgressBar { background: rgba(51, 51, 51, 0.8); position: relative; height: 0.28em; }
  .itemProgressBarForeground { position: absolute; top: 0; bottom: 0; left: 0; background-color: #00a4dc; }
  .itemProgressBarForeground-recording { background-color: #cb272a; }
  .cardText { padding: 0.06em 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cardTextCentered { text-align: center; }
  .textActionButton { background: transparent; border: 0; color: inherit; text-decoration: none; }

  /* Simulate rounded-person-cards theme conflict to verify clean Obsidian portrait normalization */
  .personCard .cardScalable { border-radius: 50%; }
  .personCard .cardOverlayContainer { clip-path: circle(50% at 50% 50%); }
  .defaultCardBackground1 { background-color: #44bae1; }

  /* Upstream detailtable.scss */
  .detailTableBodyCell, .detailTableHeaderCell { border-spacing: 0; padding: 0.4em; }
  .detailTable { border-collapse: collapse; border-spacing: 0; text-align: left; width: 100%; margin: 0 auto; }
  .detailTableHeaderCell { font-weight: 700; text-align: left; vertical-align: top; }

  /* Upstream searchfields.scss & emby-input.scss */
  .searchFieldsInner { max-width: 60em; margin: 0 auto; }
  .searchfields-icon { margin-bottom: 0.1em; margin-right: 0.25em; font-size: 2em; align-self: flex-end; color: #aaa; }
  .inputContainer { margin-bottom: 1.8em; }
  .inputLabel { display: inline-block; margin-bottom: 0.25em; }
  .emby-input { display: block; margin: 0; width: 100%; box-sizing: border-box; font-size: 110%; padding: 0.4em 0.25em; }

  /* Upstream upnextdialog.scss snippet for preset parity check */
  .upNextContainer { position: fixed; right: 1rem; bottom: 1rem; width: 24rem; transition: opacity 0.3s ease-out; }
`;

const fixture = `<!doctype html>
<html dir="ltr">
<head>
  <meta charset="utf-8"/>
  <style>${upstreamStyles}</style>
  <style>${theme}</style>
</head>
<body>
  <!-- Search Input Bar Fixture (matches SearchFields.tsx + Input.tsx) -->
  <div class="padded-left padded-right searchFields" data-testid="search-wrapper">
    <div class="searchFieldsInner flex align-items-center justify-content-center" data-testid="search-inner">
      <span class="searchfields-icon material-icons search" aria-hidden="true" data-testid="search-icon">⌕</span>
      <div class="inputContainer flex-grow" style="margin-bottom: 0;">
        <label for="searchTextInput" class="inputLabel inputLabelUnfocused"></label>
        <input id="searchTextInput" class="emby-input searchfields-txtSearch" type="text" placeholder="Search" value="Blade Runner" />
      </div>
    </div>
  </div>

  <!-- Media Card Indicators & Recording Progress Fixture -->
  <div class="itemsContainer" style="flex-wrap: wrap; padding: 1rem;">
    <div class="card portraitCard card-hoverable" data-testid="media-card">
      <div class="cardBox">
        <div class="cardScalable">
          <div class="cardPadder cardPadder-portrait"></div>
          <div class="cardImageContainer coveredImage" style="background-color: #111827;"></div>
          <div class="mediaSourceIndicator" data-testid="media-source-badge">3</div>
          <div class="cardIndicators">
            <div class="countIndicator indicator" data-testid="count-badge">4</div>
            <div class="syncIndicator indicator fullSyncIndicator" data-testid="sync-badge">
              <svg width="16" height="16" viewBox="0 0 24 24"><path d="M5 20h14v-2H5v2z"/></svg>
            </div>
          </div>
          <div class="innerCardFooter fullInnerCardFooter">
            <div is="emby-progressbar" class="itemProgressBar">
              <div class="itemProgressBarForeground itemProgressBarForeground-recording" data-testid="recording-bar" style="width: 62%;"></div>
            </div>
          </div>
        </div>
        <div class="cardText cardText-first">Live Championship Broadcast</div>
        <div class="cardText cardText-secondary">Recording in progress</div>
      </div>
    </div>

    <!-- Cast & Crew Person Card Fixture -->
    <div class="card overflowPortraitCard personCard card-hoverable" data-testid="person-card">
      <div class="cardBox cardBox-bottompadded">
        <div class="cardScalable">
          <div class="cardPadder cardPadder-overflowPortrait"></div>
          <a href="#person" class="cardImageContainer coveredImage cardContent defaultCardBackground defaultCardBackground1" data-testid="person-image">
            <span class="material-icons cardImageIcon">person</span>
          </a>
          <div class="cardOverlayContainer" data-testid="person-overlay"></div>
        </div>
        <div class="cardText cardTextCentered cardText-first" data-testid="person-name">
          <bdi><a href="#person" class="itemAction textActionButton">Sir Christopher Frank Carandini Lee</a></bdi>
        </div>
        <div class="cardText cardTextCentered cardText-secondary" data-testid="person-role">
          <bdi><span title="as Saruman the White / Count Dooku of Serenno">as Saruman the White / Count Dooku of Serenno</span></bdi>
        </div>
      </div>
    </div>
  </div>

  <!-- Wide Detail Table Fixture (Album Tracklist / Scheduled Tasks / Recordings) -->
  <div style="padding: 0 0.75rem; box-sizing: border-box; width: 100%;">
    <table class="detailTable" data-testid="detail-table">
      <thead>
        <tr>
          <th class="detailTableHeaderCell">#</th>
          <th class="detailTableHeaderCell">Track / Recording Title</th>
          <th class="detailTableHeaderCell">Artist / Channel</th>
          <th class="detailTableHeaderCell">Format &amp; Audio Stream</th>
          <th class="detailTableHeaderCell">Schedule Status</th>
          <th class="detailTableHeaderCell">Duration</th>
        </tr>
      </thead>
      <tbody>
        <tr class="detailTableBodyRow-shaded" data-testid="table-row-1">
          <td class="detailTableBodyCell">01</td>
          <td class="detailTableBodyCell"><button type="button" class="button-link" data-testid="row-focus-btn">Midnight City (2026 Remastered Spatial Mix)</button></td>
          <td class="detailTableBodyCell">M83 · Hurry Up, We're Dreaming</td>
          <td class="detailTableBodyCell">FLAC 24-bit / 96kHz · Dolby Atmos</td>
          <td class="detailTableBodyCell">Synced · Ready</td>
          <td class="detailTableBodyCell">04:03</td>
        </tr>
        <tr class="detailTableBodyRow-shaded" data-testid="table-row-2">
          <td class="detailTableBodyCell">02</td>
          <td class="detailTableBodyCell"> Sovereign Glass Horizon</td>
          <td class="detailTableBodyCell">Obsidian Ensemble</td>
          <td class="detailTableBodyCell">PCM Stereo Lossless</td>
          <td class="detailTableBodyCell">Scheduled 21:00 UTC</td>
          <td class="detailTableBodyCell">05:48</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="upNextContainer hide" data-testid="upnext-preset"></div>
</body>
</html>`;

let browser;

before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.OBSIDIAN_CHROMIUM_PATH || undefined,
    args: ['--no-sandbox']
  });
});

after(async () => {
  if (browser) await browser.close();
});

for (const direction of ['ltr', 'rtl']) {
  test(`Person detail keeps the name and biography beside the portrait (${direction})`, async () => {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    try {
      await page.setContent(`<!doctype html>
        <html dir="${direction}">
        <style>
          ${upstreamStyles}
          /* A wide artwork wrapper must not size the desktop grid track. */
          .detailImageContainer.hide-mobile { width: 82vw; }
        </style>
        <style>${theme}</style>
        <main class="itemDetailPage">
          <div class="detailPageWrapperContainer">
            <div class="detailPagePrimaryContainer">
              <div class="detailImageContainer hide-mobile">
                <div class="card portraitCard"><div class="cardPadder cardPadder-portrait"></div></div>
              </div>
              <div class="detailRibbon padded-left padded-right">
                <div class="infoWrapper">
                  <div class="nameContainer"><h1 class="itemName"><bdi>Philip Glenister</bdi></h1></div>
                </div>
                <div class="mainDetailButtons"></div>
              </div>
              <div class="detailPagePrimaryContent padded-right">
                <div class="detailSection">
                  <div class="detailSectionContent">
                    <p class="overview">Philip Glenister has appeared in television, film, and theatre.</p>
                  </div>
                  <div class="itemDetailsGroup"></div>
                  <div id="listChildrenCollapsible" class="verticalSection detailVerticalSection">
                    <div id="childrenContent"><h2>Filmography</h2></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
        </html>`);

      const measure = () => page.evaluate(dir => {
        const bounds = selector => {
          const { left, right, width, top, bottom, height } = document.querySelector(selector).getBoundingClientRect();
          return dir === 'rtl'
            ? { start: -right, end: -left, width, top, bottom, height }
            : { start: left, end: right, width, top, bottom, height };
        };

        return {
          panel: bounds('.detailPagePrimaryContainer'),
          artwork: bounds('.detailImageContainer'),
          title: bounds('.itemName'),
          bio: bounds('.overview'),
          credits: bounds('#listChildrenCollapsible')
        };
      }, direction);

      for (const artClass of ['portraitCard', 'backdropCard', 'bannerCard']) {
        await page.locator('.detailImageContainer > .card').evaluate((card, name) => {
          card.className = `card ${name}`;
        }, artClass);
        const { panel, artwork, title, bio, credits } = await measure();
        assert.ok(title.width > 400 && title.height < 80, 'Name must fit on one line');
        assert.equal(artwork.width, artClass === 'portraitCard' ? 288 : 400);
        assert.equal(bio.start, title.start, 'Name and biography must start at the same edge');
        assert.ok(title.start > artwork.end && bio.end < panel.end, 'Text must fit beside the artwork');
        assert.equal(credits.start, artwork.start, 'Filmography must span both columns');
        assert.ok(credits.bottom > credits.top && credits.top > Math.max(artwork.bottom, bio.bottom));
      }

      await page.locator('.detailImageContainer').evaluate(artwork => artwork.replaceChildren());
      const { title, bio, credits } = await measure();
      assert.equal(title.start, credits.start, 'Without artwork, the text starts at the panel inset');
      assert.equal(bio.start, title.start);
      assert.ok(credits.top > bio.bottom, 'Without artwork, filmography must remain below the biography');
    } finally {
      await page.close();
    }
  });

  test(`Detail page plugin discovery sections span full width across desktop and mobile (${direction})`, async () => {
    const discoveryHtml = `<!doctype html>
      <html dir="${direction}">
      <style>
        ${upstreamStyles}
        .vertical-wrap { display: flex; flex-direction: row; flex-wrap: wrap; }
        .overflowPortraitCard { width: 10vw; min-width: 170px; }
        @media (max-width: 767px) { .overflowPortraitCard { width: 40vw; min-width: 140px; } }
        .jellyseerr-discovery-section { margin-top: 1.5em; }
        .jellyseerr-discovery-meta { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; column-gap: .4em; }
        .jellyseerr-discovery-summary { grid-area: 1 / 1; min-width: 0; margin: 0; }
        .jellyseerr-discovery-bar { grid-area: 1 / 2; justify-self: end; display: flex; align-items: center; gap: .5em 1em; min-width: 0; }
        .jellyseerr-discovery-filter { display: inline-flex; align-items: center; min-width: 0; }
        .jellyseerr-sort-btn.emby-tab-button, .jellyseerr-filters-btn.emby-tab-button { flex: none; }
        @media (max-width: 34em) {
          .jellyseerr-discovery-bar[data-has-filter] { grid-area: 2 / 1 / 3 / -1; justify-self: stretch; }
          .jellyseerr-discovery-filter { flex: 1 1 auto; }
        }
        .jellyseerr-join-jump { display: block; width: fit-content; max-width: 100%; }
      </style>
      <style>${theme}</style>
      <main id="itemDetailPage" class="page libraryPage itemDetailPage">
        <div class="detailPageWrapperContainer">
          <div class="detailPagePrimaryContainer">
            <div class="detailImageContainer hide-mobile">
              <div class="card portraitCard"><div class="cardPadder cardPadder-portrait"></div></div>
            </div>
            <div class="detailRibbon padded-left padded-right">
              <div class="infoWrapper">
                <div class="nameContainer"><h1 class="itemName"><bdi>Tom Holland</bdi></h1></div>
              </div>
              <div class="mainDetailButtons"></div>
            </div>
            <div class="detailPagePrimaryContent padded-right">
              <div class="detailSection">
                <form class="trackSelections hide focuscontainer-x"></form>
                <div class="recordingFields hide"></div>
                <div class="detailSectionContent">
                  <p class="overview">Thomas Stanley Holland is an English actor.</p>
                </div>
                <div class="itemDetailsGroup"></div>
                <button type="button" class="jellyseerr-join-jump jellyseerr-join-jump-start">Go to More with Tom Holland</button>
                <div id="listChildrenCollapsible" class="verticalSection detailVerticalSection">
                  <h2 class="sectionTitle sectionTitle-cards"><span>Movies</span></h2>
                  <div id="childrenContent"><div class="itemsContainer vertical-wrap">
                    <div class="card overflowPortraitCard"><div class="cardBox"><div class="cardScalable"><div class="cardPadder cardPadder-overflowPortrait"></div></div></div></div>
                  </div></div>
                </div>
                <div class="verticalSection jellyseerr-person-discovery-section jellyseerr-discovery-section detailVerticalSection" style="order: 99;">
                  <div class="jellyseerr-discovery-header" data-has-filter="">
                    <h2 class="sectionTitle sectionTitle-cards">More with <span class="jellyseerr-discovery-name">Tom Holland</span></h2>
                    <div class="jellyseerr-discovery-meta">
                      <p class="jellyseerr-discovery-summary">Not in the library</p>
                      <div class="jellyseerr-discovery-bar" data-has-filter="">
                        <div class="jellyseerr-discovery-filter" role="group">
                          <button type="button" class="jellyseerr-filter-btn emby-tab-button emby-tab-button-active">All</button>
                          <button type="button" class="jellyseerr-filter-btn emby-tab-button">Movies</button>
                          <button type="button" class="jellyseerr-filter-btn emby-tab-button">Series</button>
                        </div>
                        <button type="button" class="jellyseerr-filters-btn emby-tab-button emby-button">F</button>
                        <button type="button" class="jellyseerr-sort-btn emby-tab-button emby-button">Popular</button>
                      </div>
                    </div>
                  </div>
                  <div is="emby-itemscontainer" class="itemsContainer vertical-wrap">
                    ${Array.from({ length: 8 }, (_, idx) => `<div class="card card-hoverable jellyseerr-card overflowPortraitCard"><div class="cardBox"><div class="cardScalable"><div class="cardPadder cardPadder-overflowPortrait"></div></div><div class="cardText cardText-first">Item ${idx + 1}</div></div></div>`).join('')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      </html>`;

    for (const viewport of [
      { width: 1920, height: 1080 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 }
    ]) {
      const page = await browser.newPage({ viewport });
      try {
        await page.setContent(discoveryHtml);
        const measure = () => page.evaluate(dir => {
          const bounds = sel => {
            const { left, right, width, top, bottom, height } = document.querySelector(sel).getBoundingClientRect();
            return dir === 'rtl'
              ? { start: -right, end: -left, left, right, width, top, bottom, height }
              : { start: left, end: right, left, right, width, top, bottom, height };
          };
          const cards = [...document.querySelectorAll('.jellyseerr-discovery-section .card')];
          const firstRowTop = cards[0].getBoundingClientRect().top;
          const cardsPerRow = cards.filter(c => Math.abs(c.getBoundingClientRect().top - firstRowTop) < 5).length;
          const tabBtns = [...document.querySelectorAll('.jellyseerr-discovery-bar .emby-tab-button')].map(el => el.getBoundingClientRect());
          let tabsOverlap = false;
          for (let i = 0; i < tabBtns.length; i++) {
            for (let j = i + 1; j < tabBtns.length; j++) {
              const a = tabBtns[i];
              const b = tabBtns[j];
              if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) {
                tabsOverlap = true;
              }
            }
          }
          return {
            docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            panel: bounds('.detailPagePrimaryContainer'),
            artwork: bounds('.detailImageContainer'),
            bio: bounds('.overview'),
            jump: bounds('.jellyseerr-join-jump'),
            credits: bounds('#listChildrenCollapsible'),
            discovery: bounds('.jellyseerr-discovery-section'),
            summary: bounds('.jellyseerr-discovery-summary'),
            bar: bounds('.jellyseerr-discovery-bar'),
            cardsPerRow,
            tabsOverlap
          };
        }, direction);

        const m = await measure();
        assert.equal(m.docOverflow, 0, `No horizontal overflow at ${viewport.width}x${viewport.height}`);
        assert.ok(Math.abs(m.discovery.width - m.credits.width) <= 1, `Discovery section width (${m.discovery.width}) must match #listChildrenCollapsible (${m.credits.width}) at ${viewport.width}px`);
        assert.ok(Math.abs(m.discovery.start - m.credits.start) <= 1, 'Discovery section must align with #listChildrenCollapsible');
        assert.ok(m.discovery.top >= m.credits.bottom, 'Discovery section must render below #listChildrenCollapsible');
        assert.ok(m.bar.left >= m.panel.left - 0.5 && m.bar.right <= m.panel.right + 0.5, 'Discovery controls must stay inside the hero panel');
        assert.equal(m.tabsOverlap, false, `Discovery filter/sort tabs must not overlap at ${viewport.width}px`);

        if (viewport.width >= 768) {
          assert.ok(m.discovery.width > m.artwork.width * 2, 'Discovery section must span both grid columns, not just the artwork column');
          assert.ok(m.cardsPerRow >= (viewport.width >= 1920 ? 6 : 3), `Expected multi-column card grid at ${viewport.width}px, got ${m.cardsPerRow}`);
          assert.ok(m.summary.height < 40, 'Summary label must stay on a single line on desktop');
          assert.ok(m.jump.top >= Math.max(m.artwork.bottom, m.bio.bottom) - 0.5, 'Jump link must sit below hero artwork and biography');
          assert.ok(m.jump.width < m.credits.width, 'Jump link must preserve intrinsic fit-content width');
        } else {
          assert.ok(m.cardsPerRow >= 2, `Expected >=2 cards per row on mobile (${viewport.width}px), got ${m.cardsPerRow}`);
        }

        if (viewport.width === 1920) {
          await page.locator('.detailImageContainer').evaluate(artwork => artwork.replaceChildren());
          const noArt = await measure();
          assert.equal(noArt.docOverflow, 0);
          assert.ok(noArt.jump.top >= noArt.bio.bottom - 0.5 && noArt.credits.top >= noArt.jump.bottom - 0.5 && noArt.discovery.top >= noArt.credits.bottom - 0.5, 'Without artwork, hero bio, jump link, credits, and discovery must stay in order');
          assert.ok(Math.abs(noArt.discovery.width - noArt.credits.width) <= 1);
        }
      } finally {
        await page.close();
      }
    }
  });

  test(`Detail page secondary built-in and Seer sections stay visible and scrollable across mobile portrait, mobile landscape, and desktop (${direction})`, async () => {
    const mkCards = (prefix, count, person) => Array.from({ length: count }, (_, idx) => `
      <div class="card overflowPortraitCard ${person ? 'personCard' : ''} card-hoverable">
        <div class="cardBox cardBox-bottompadded">
          <div class="cardScalable">
            <div class="cardPadder cardPadder-overflowPortrait"></div>
            <div class="cardImageContainer coveredImage cardContent"></div>
          </div>
          <div class="cardText cardTextCentered cardText-first"><bdi>${prefix} ${idx + 1}</bdi></div>
          <div class="cardText cardTextCentered cardText-secondary"><bdi>Sub ${idx + 1}</bdi></div>
        </div>
      </div>`).join('');

    const buildSecondaryHtml = ({ layoutClass, wrapDetailPageContent, includeScrollButtons }) => {
      const scrollButtons = includeScrollButtons
        ? `<div class="emby-scrollbuttons" data-testid="scroll-buttons"><button type="button" class="emby-scrollbuttons-button" data-testid="scroll-next-btn">&gt;</button></div>`
        : '';
      const sections = `
        <div id="childrenCollapsible" class="hide verticalSection detailVerticalSection">
          <h2 class="sectionTitle sectionTitle-cards hide"><span>Hidden</span></h2>
        </div>
        <div id="castCollapsible" class="verticalSection detailVerticalSection">
          <h2 id="peopleHeader" class="sectionTitle sectionTitle-cards padded-right">Cast &amp; Crew</h2>
          ${scrollButtons}
          <div is="emby-scroller" class="padded-top-focusscale padded-bottom-focusscale no-padding emby-scroller scrollX hiddenScrollX" data-centerfocus="true">
            <div id="castContent" is="emby-itemscontainer" class="scrollSlider focuscontainer-x itemsContainer">${mkCards('Actor', 14, true)}</div>
          </div>
        </div>
        <div id="similarCollapsible" class="verticalSection detailVerticalSection verticalSection-extrabottompadding">
          <h2 class="sectionTitle sectionTitle-cards padded-right">More Like This</h2>
          <div is="emby-scroller" class="padded-top-focusscale padded-bottom-focusscale no-padding emby-scroller scrollX hiddenScrollX" data-centerfocus="true">
            <div is="emby-itemscontainer" class="scrollSlider focuscontainer-x itemsContainer similarContent">${mkCards('Similar', 14, false)}</div>
          </div>
        </div>
        <div id="seerRecommended" class="verticalSection emby-scroller-container jellyseerr-details-section" data-jellyseerr-section="true">
          <h2 class="sectionTitle sectionTitle-cards focuscontainer-x padded-right">Recommended</h2>
          <div is="emby-scroller" class="padded-top-focusscale padded-bottom-focusscale no-padding emby-scroller" data-horizontal="true" data-centerfocus="card" data-scroll-mode-x="custom" style="scroll-snap-type: none; touch-action: auto; overscroll-behavior-x: contain;">
            <div is="emby-itemscontainer" class="focuscontainer-x itemsContainer scrollSlider animatedScrollX" style="white-space: nowrap;">${mkCards('Rec', 18, false)}</div>
          </div>
        </div>
        <div id="seerSimilar" class="verticalSection emby-scroller-container jellyseerr-details-section" data-jellyseerr-section="true">
          <h2 class="sectionTitle sectionTitle-cards focuscontainer-x padded-right">Similar</h2>
          <div is="emby-scroller" class="padded-top-focusscale padded-bottom-focusscale no-padding emby-scroller scrollX hiddenScrollX" data-horizontal="true" data-centerfocus="card" data-scroll-mode-x="custom" style="scroll-snap-type: none; touch-action: auto; overscroll-behavior-x: contain;">
            <div is="emby-itemscontainer" class="focuscontainer-x itemsContainer scrollSlider animatedScrollX" style="white-space: nowrap;">${mkCards('SeerSim', 18, false)}</div>
          </div>
        </div>`;

      return `<!doctype html>
      <html dir="${direction}" class="${layoutClass}">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>
          ${upstreamStyles}
          .emby-scroller-container { position: relative; }
          .emby-scrollbuttons { position: absolute; top: 0; right: 0; z-index: 1; display: flex; align-items: center; min-width: 104px; min-height: 24px; padding-top: 0.4em; }
          [dir="rtl"] .emby-scrollbuttons { right: auto; left: 0; }
          .emby-scroller { display: block; }
          .scrollX { overflow-x: auto; overflow-y: hidden; }
          .scrollSlider { display: flex; flex-wrap: nowrap; }
          .overflowPortraitCard { width: 16vw; min-width: 145px; flex-shrink: 0; }
          @media (max-width: 767px) { .overflowPortraitCard { width: 38vw; min-width: 130px; } }
          .detailPageSecondaryContainer { padding-top: 1em; }
          .detailPageContent { display: flex; flex-direction: column; padding-left: 5%; padding-right: 5%; }
          .layout-desktop .detailPageContent { padding-left: 32.45vw; padding-right: 2%; }
          [dir="rtl"].layout-desktop .detailPageContent { padding-left: 2%; padding-right: 32.45vw; }
        </style>
        <style>${theme}</style>
      </head>
      <body>
        <main id="itemDetailPage" class="page libraryPage itemDetailPage noSecondaryNavPage selfBackdropPage">
          <div class="detailPageWrapperContainer">
            <div class="detailPagePrimaryContainer">
              <div class="detailImageContainer hide-mobile">
                <div class="card portraitCard"><div class="cardBox"><div class="cardScalable"><div class="cardPadder cardPadder-portrait"></div></div></div></div>
              </div>
              <div class="detailRibbon padded-left padded-right">
                <div class="infoWrapper"><div class="nameContainer"><h1 class="itemName"><bdi>Sample Movie</bdi></h1></div></div>
                <div class="mainDetailButtons"></div>
              </div>
              <div class="detailPagePrimaryContent padded-right">
                <div class="detailSection"><div class="detailSectionContent"><p class="overview">Overview text.</p></div></div>
              </div>
            </div>
            <div class="detailPageSecondaryContainer padded-left padded-bottom-page">
              ${wrapDetailPageContent ? `<div class="detailPageContent">${sections}</div>` : sections}
            </div>
          </div>
        </main>
      </body>
      </html>`;
    };

    const cases = [
      { label: 'mobile-portrait-12', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, layoutClass: 'layout-mobile', wrapDetailPageContent: false, includeScrollButtons: false },
      { label: 'mobile-portrait-1011', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, layoutClass: 'layout-mobile', wrapDetailPageContent: true, includeScrollButtons: false },
      { label: 'mobile-landscape-844-12', viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, layoutClass: 'layout-mobile', wrapDetailPageContent: false, includeScrollButtons: false },
      { label: 'mobile-landscape-926-1011', viewport: { width: 926, height: 441 }, isMobile: true, hasTouch: true, layoutClass: 'layout-mobile', wrapDetailPageContent: true, includeScrollButtons: false },
      { label: 'tablet-768', viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true, layoutClass: 'layout-mobile', wrapDetailPageContent: false, includeScrollButtons: false },
      { label: 'desktop-1920', viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, layoutClass: 'layout-desktop', wrapDetailPageContent: false, includeScrollButtons: true }
    ];

    for (const c of cases) {
      const context = await browser.newContext({ viewport: c.viewport, isMobile: c.isMobile, hasTouch: c.hasTouch });
      const page = await context.newPage();
      try {
        await page.setContent(buildSecondaryHtml(c));
        const m = await page.evaluate(({ dir, isMobile, includeScrollButtons }) => {
          const toLogical = rect => dir === 'rtl'
            ? { start: -rect.right, end: -rect.left, left: rect.left, right: rect.right, width: rect.width, height: rect.height, top: rect.top }
            : { start: rect.left, end: rect.right, left: rect.left, right: rect.right, width: rect.width, height: rect.height, top: rect.top };

          const sec = document.querySelector('.detailPageSecondaryContainer');
          const secStyle = getComputedStyle(sec);
          const hiddenSection = document.querySelector('#childrenCollapsible');
          const ids = ['castCollapsible', 'similarCollapsible', 'seerRecommended', 'seerSimilar'];
          const rows = {};

          for (const id of ids) {
            const el = document.getElementById(id);
            const h2 = el.querySelector('h2.sectionTitle');
            const scroller = el.querySelector('.emby-scroller');
            const firstCard = el.querySelector('.card');
            const elStyle = getComputedStyle(el);
            const h2Style = getComputedStyle(h2);
            const scStyle = getComputedStyle(scroller);

            const beforeScroll = scroller.scrollLeft;
            scroller.scrollLeft = dir === 'rtl' ? -120 : 120;
            const afterScroll = scroller.scrollLeft;
            scroller.scrollLeft = 0;

            rows[id] = {
              rect: toLogical(el.getBoundingClientRect()),
              position: elStyle.position,
              h2Rect: toLogical(h2.getBoundingClientRect()),
              h2Position: h2Style.position,
              h2ZIndex: parseInt(h2Style.zIndex, 10),
              h2Opacity: parseFloat(h2Style.opacity),
              scrollerOverflowX: scStyle.overflowX,
              scrollerClientW: scroller.clientWidth,
              scrollerScrollW: scroller.scrollWidth,
              didScroll: Math.abs(afterScroll - beforeScroll) > 10,
              firstCardRect: toLogical(firstCard.getBoundingClientRect())
            };
          }

          let scrollButtonClickable = null;
          let scrollButtonsZIndex = null;
          if (includeScrollButtons) {
            const wrap = document.querySelector('[data-testid="scroll-buttons"]');
            const btn = document.querySelector('[data-testid="scroll-next-btn"]');
            btn.scrollIntoView({ block: 'center' });
            const r = btn.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            scrollButtonClickable = hit === btn || btn.contains(hit);
            scrollButtonsZIndex = parseInt(getComputedStyle(wrap).zIndex, 10);
          }

          return {
            docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            viewportW: document.documentElement.clientWidth,
            secPosition: secStyle.position,
            secZIndex: parseInt(secStyle.zIndex, 10),
            secIsolation: secStyle.isolation,
            hiddenDisplay: getComputedStyle(hiddenSection).display,
            rows,
            scrollButtonClickable,
            scrollButtonsZIndex,
            isMobile
          };
        }, { dir: direction, isMobile: c.isMobile, includeScrollButtons: c.includeScrollButtons });

        assert.equal(m.viewportW, c.viewport.width, `${c.label} (${direction}): layout viewport width must match emulated viewport`);
        assert.equal(m.docOverflow, 0, `${c.label} (${direction}): zero horizontal page overflow`);
        assert.equal(m.secPosition, 'relative', `${c.label}: .detailPageSecondaryContainer must be positioned`);
        assert.equal(m.secZIndex, 1, `${c.label}: .detailPageSecondaryContainer must stack above viewport scrim`);
        assert.equal(m.secIsolation, 'isolate', `${c.label}: .detailPageSecondaryContainer must isolate paint context`);
        assert.equal(m.hiddenDisplay, 'none', `${c.label}: hidden .verticalSection.hide must stay display: none`);

        const base = m.rows.castCollapsible;
        for (const [id, row] of Object.entries(m.rows)) {
          assert.equal(row.position, 'relative', `${c.label} #${id}: section must be position: relative`);
          assert.ok(Math.abs(row.rect.width - base.rect.width) <= 1, `${c.label} #${id}: width (${row.rect.width}) must match #castCollapsible (${base.rect.width})`);
          assert.ok(Math.abs(row.rect.start - base.rect.start) <= 1, `${c.label} #${id}: start edge must align with #castCollapsible`);
          assert.ok(row.rect.left >= -0.5 && row.rect.right <= m.viewportW + 0.5, `${c.label} #${id}: section must stay inside viewport`);

          assert.equal(row.h2Position, 'relative', `${c.label} #${id}: h2.sectionTitle must be position: relative`);
          assert.ok(row.h2ZIndex >= 2, `${c.label} #${id}: h2.sectionTitle z-index must be >= 2`);
          assert.equal(row.h2Opacity, 1, `${c.label} #${id}: h2.sectionTitle must remain opaque`);
          assert.ok(row.h2Rect.height >= 20, `${c.label} #${id}: h2.sectionTitle must have non-zero height`);
          assert.ok(row.h2Rect.left >= -0.5 && row.h2Rect.right <= m.viewportW + 0.5, `${c.label} #${id}: h2.sectionTitle must remain inside viewport`);
          assert.ok(Math.abs(row.h2Rect.start - row.rect.start) <= 1, `${c.label} #${id}: h2.sectionTitle must align with section start edge`);
          assert.ok(Math.abs(row.firstCardRect.start - base.firstCardRect.start) <= 2, `${c.label} #${id}: first card must start at row start edge, not mid-carousel`);

          assert.ok(row.scrollerScrollW > row.scrollerClientW, `${c.label} #${id}: carousel content must overflow its scroller to be scrollable`);
          if (c.isMobile) {
            assert.equal(row.scrollerOverflowX, 'auto', `${c.label} #${id}: mobile/touch scroller must allow native overflow-x: auto even without .scrollX`);
            assert.equal(row.didScroll, true, `${c.label} #${id}: mobile/touch scroller must scroll horizontally`);
          }
        }

        if (c.includeScrollButtons) {
          assert.ok(m.scrollButtonsZIndex > m.rows.castCollapsible.h2ZIndex, `${c.label}: .emby-scrollbuttons must stack above .sectionTitle`);
          assert.equal(m.scrollButtonClickable, true, `${c.label}: desktop .emby-scrollbuttons must stay clickable and not intercepted by .sectionTitle`);
        }
      } finally {
        await context.close();
      }
    }
  });
}

test('Library cover pack includes valid 1920x1080 PNG headers for Music & Playlists and synced docs', () => {
  const expectedCovers = ['movies.png', 'tv.png', 'live-tv.png', 'collections.png', 'music.png', 'playlists.png'];
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  for (const file of expectedCovers) {
    const coverPath = path.join(ROOT_DIR, 'assets', 'covers', file);
    assert.ok(fs.existsSync(coverPath), `Expected library cover ${file} to exist`);
    const buf = fs.readFileSync(coverPath);
    assert.ok(buf.length > 500 * 1024, `Expected ${file} to be a high-detail PNG (>500 KB), got ${buf.length} bytes`);
    assert.deepEqual(buf.subarray(0, 8), pngMagic, `${file} must begin with valid PNG signature`);
    assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR', `${file} must start with IHDR chunk`);
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    assert.equal(width, 1920, `${file} PNG width must be 1920px`);
    assert.equal(height, 1080, `${file} PNG height must be 1080px`);
  }

  const readme = fs.readFileSync(path.join(ROOT_DIR, 'README.md'), 'utf8');
  const presetsDoc = fs.readFileSync(path.join(ROOT_DIR, 'docs', 'presets.md'), 'utf8');
  assert.ok(readme.includes('assets/covers/music.png'), 'README.md must document assets/covers/music.png');
  assert.ok(readme.includes('assets/covers/playlists.png'), 'README.md must document assets/covers/playlists.png');
  assert.ok(readme.includes('](./docs/presets.md)'), 'README.md must link to the presets guide');
  assert.ok(presetsDoc.includes('.upNextContainer'), 'docs/presets.md Lite Preset must include .upNextContainer');
});

for (const direction of ['ltr', 'rtl']) {
  test(`Card badges, recording progress bar, and personCard framing/truncation (${direction})`, async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    try {
      await page.setContent(fixture);
      await page.evaluate(dir => { document.documentElement.dir = dir; }, direction);

      const metrics = await page.evaluate(() => {
        const ms = document.querySelector('[data-testid="media-source-badge"]');
        const count = document.querySelector('[data-testid="count-badge"]');
        const sync = document.querySelector('[data-testid="sync-badge"]');
        const rec = document.querySelector('[data-testid="recording-bar"]');
        const cardRect = document.querySelector('[data-testid="media-card"] .cardScalable').getBoundingClientRect();
        const indicatorsRect = document.querySelector('.cardIndicators').getBoundingClientRect();
        const msRect = ms.getBoundingClientRect();

        const msStyle = getComputedStyle(ms);
        const countStyle = getComputedStyle(count);
        const syncStyle = getComputedStyle(sync);
        const recStyle = getComputedStyle(rec);

        const personCard = document.querySelector('[data-testid="person-card"]');
        const personBox = personCard.querySelector('.cardBox');
        const personImage = document.querySelector('[data-testid="person-image"]');
        const personOverlay = document.querySelector('[data-testid="person-overlay"]');
        const personNameBdi = document.querySelector('[data-testid="person-name"] > bdi');
        const personNameLink = document.querySelector('[data-testid="person-name"] .textActionButton');
        const personRole = document.querySelector('[data-testid="person-role"]');

        return {
          msBg: msStyle.backgroundImage,
          msRadius: parseFloat(msStyle.borderRadius),
          msFontSize: msStyle.fontSize,
          countFontSize: countStyle.fontSize,
          msPaddingTop: msStyle.paddingTop,
          countPaddingTop: countStyle.paddingTop,
          msColor: msStyle.color,
          msInsideCard: msRect.left >= cardRect.left && msRect.right <= cardRect.right,
          msSeparatedFromIndicators: msRect.right <= indicatorsRect.left || indicatorsRect.right <= msRect.left,
          syncBg: syncStyle.backgroundImage,
          syncColor: syncStyle.color,
          syncRadius: parseFloat(syncStyle.borderRadius),
          syncSvgFill: getComputedStyle(sync.querySelector('svg')).fill,
          recBg: recStyle.backgroundImage,
          recShadow: recStyle.boxShadow,
          personContain: getComputedStyle(personCard).contain,
          personOverflow: getComputedStyle(personCard).overflow,
          personBoxOverflow: getComputedStyle(personBox).overflow,
          personScalableRadius: getComputedStyle(personCard.querySelector('.cardScalable')).borderTopLeftRadius,
          personScalableBottomRadius: getComputedStyle(personCard.querySelector('.cardScalable')).borderBottomLeftRadius,
          personClipPath: getComputedStyle(personOverlay).clipPath,
          personBgPos: getComputedStyle(personImage).backgroundPosition,
          personDefaultBg: getComputedStyle(personImage).backgroundImage,
          nameLinkOverflow: getComputedStyle(personNameLink).textOverflow,
          nameBdiOverflow: getComputedStyle(personNameBdi).textOverflow,
          roleOverflow: getComputedStyle(personRole).textOverflow,
          nameFitsBox: personNameLink.getBoundingClientRect().width <= personBox.getBoundingClientRect().width,
          roleFitsBox: personRole.getBoundingClientRect().width <= personBox.getBoundingClientRect().width
        };
      });

      assert.ok(metrics.msBg.includes('linear-gradient') && metrics.msBg.includes('56, 189, 248'), '.mediaSourceIndicator must use cyan-to-indigo glass gradient');
      assert.ok(metrics.msRadius >= 999, '.mediaSourceIndicator must have pill geometry');
      assert.equal(metrics.msFontSize, metrics.countFontSize, '.mediaSourceIndicator font-size must match .countIndicator');
      assert.equal(metrics.msPaddingTop, metrics.countPaddingTop, '.mediaSourceIndicator padding must match .countIndicator');
      assert.equal(metrics.msColor, 'rgb(255, 255, 255)');
      assert.ok(metrics.msInsideCard && metrics.msSeparatedFromIndicators, '.mediaSourceIndicator must not collide with .cardIndicators in LTR or RTL');

      assert.ok(metrics.syncBg.includes('linear-gradient') && metrics.syncBg.includes('16, 185, 129'), '.fullSyncIndicator must use emerald glass gradient');
      assert.ok(metrics.syncRadius >= 999, '.fullSyncIndicator must render as a circular/pill glass badge');
      assert.equal(metrics.syncColor, 'rgb(255, 255, 255)');
      assert.equal(metrics.syncSvgFill, 'rgb(255, 255, 255)');

      assert.ok(
        metrics.recBg.includes('linear-gradient') &&
        metrics.recBg.includes('244, 63, 94') &&
        metrics.recBg.includes('251, 113, 133'),
        '.itemProgressBarForeground-recording must apply glowing rose-crimson gradient'
      );
      assert.notEqual(metrics.recShadow, 'none', '.itemProgressBarForeground-recording must include rose halo glow');

      assert.ok(!metrics.personContain.includes('paint'), '.personCard must not contain: paint (prevents clipping hover lift)');
      assert.equal(metrics.personOverflow, 'visible');
      assert.equal(metrics.personBoxOverflow, 'visible');
      assert.equal(metrics.personScalableRadius, '14px', '.personCard portrait top corners must match .cardBox');
      assert.equal(metrics.personScalableBottomRadius, '0px', '.personCard portrait bottom corners must meet footer tray cleanly');
      assert.equal(metrics.personClipPath, 'none', '.personCard overlay must clear circular clip-path');
      assert.equal(metrics.personBgPos, '50% 20%', '.personCard headshots must align to upper-third facial focal point');
      assert.ok(metrics.personDefaultBg.includes('linear-gradient'), '.personCard fallback background must use dark slate glass');
      assert.equal(metrics.nameLinkOverflow, 'ellipsis');
      assert.equal(metrics.nameBdiOverflow, 'ellipsis');
      assert.equal(metrics.roleOverflow, 'ellipsis');
      assert.ok(metrics.nameFitsBox && metrics.roleFitsBox, 'Long actor names and roles must truncate cleanly inside .personCard');

      // Hover lift verification on fine-pointer desktop
      await page.getByTestId('person-card').hover();
      const hoverTransform = await page.locator('[data-testid="person-card"] .cardBox').evaluate(el => getComputedStyle(el).transform);
      assert.notEqual(hoverTransform, 'none', '.personCard must elevate smoothly on pointer hover');
    } finally {
      await page.close();
    }
  });
}

for (const viewport of [
  { width: 320, height: 480 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 844, height: 390 },
  { width: 1656, height: 1269 },
  { width: 1920, height: 1080 },
  { width: 3840, height: 2160 }
]) {
  for (const direction of ['ltr', 'rtl']) {
    test(`Detail table & search input responsive layout at ${viewport.width}x${viewport.height} (${direction})`, async () => {
      const page = await browser.newPage({ viewport });
      try {
        await page.setContent(fixture);
        await page.evaluate(dir => { document.documentElement.dir = dir; }, direction);

        const metrics = await page.evaluate(() => {
          const table = document.querySelector('[data-testid="detail-table"]');
          const th = table.querySelector('.detailTableHeaderCell');
          const tdFirstRow = table.querySelector('[data-testid="table-row-1"] .detailTableBodyCell');
          const tdLastRow = table.querySelector('[data-testid="table-row-2"] .detailTableBodyCell');
          const tableStyle = getComputedStyle(table);
          const thStyle = getComputedStyle(th);
          const tdStyle = getComputedStyle(tdFirstRow);
          const tdLastStyle = getComputedStyle(tdLastRow);

          const searchInner = document.querySelector('[data-testid="search-inner"]');
          const searchIcon = document.querySelector('[data-testid="search-icon"]');
          const searchInput = document.querySelector('#searchTextInput');
          const emptyLabel = searchInner.querySelector('.inputLabel');
          const iconRect = searchIcon.getBoundingClientRect();
          const inputRect = searchInput.getBoundingClientRect();
          const iconStyle = getComputedStyle(searchIcon);

          return {
            docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            tableRight: table.getBoundingClientRect().right,
            tableLeft: table.getBoundingClientRect().left,
            tableBg: tableStyle.backgroundImage,
            tableBlur: tableStyle.backdropFilter,
            tableRadius: parseFloat(tableStyle.borderRadius),
            tableOverflowX: tableStyle.overflowX,
            thTransform: thStyle.textTransform,
            thTracking: parseFloat(thStyle.letterSpacing),
            thColor: thStyle.color,
            thBorderBottom: parseFloat(thStyle.borderBottomWidth),
            tdBorderBottom: parseFloat(tdStyle.borderBottomWidth),
            tdLastBorderBottom: parseFloat(tdLastStyle.borderBottomWidth),
            emptyLabelDisplay: getComputedStyle(emptyLabel).display,
            iconColor: iconStyle.color,
            iconCenterDeltaY: Math.abs((iconRect.top + iconRect.height / 2) - (inputRect.top + inputRect.height / 2)),
            iconSeparated: iconRect.right <= inputRect.left + 0.5 || inputRect.right <= iconRect.left + 0.5,
            searchInsideViewport: Math.min(iconRect.left, inputRect.left) >= 0 && Math.max(iconRect.right, inputRect.right) <= document.documentElement.clientWidth
          };
        });

        assert.equal(metrics.docOverflow, 0, `Document must have zero horizontal overflow at ${viewport.width}x${viewport.height}`);
        assert.ok(metrics.tableLeft >= 0 && metrics.tableRight <= viewport.width + 0.5, '.detailTable must stay bounded within viewport');
        assert.ok(metrics.tableBg.includes('linear-gradient'), '.detailTable must apply frosted glass panel background');
        assert.ok(metrics.tableBlur.includes('blur('), '.detailTable must apply frosted backdrop-filter');
        assert.ok(metrics.tableRadius >= 12, '.detailTable must have rounded glass corners');
        if (viewport.width <= 900) {
          assert.equal(metrics.tableOverflowX, 'auto', 'Compact/mobile viewports must enable horizontal scroll safety on .detailTable');
        }
        assert.equal(metrics.thTransform, 'uppercase', '.detailTableHeaderCell must be uppercase');
        assert.ok(metrics.thTracking > 0.5, '.detailTableHeaderCell must have wide letter-spacing');
        assert.equal(metrics.thColor, 'rgb(203, 213, 225)', '.detailTableHeaderCell must use --obs-slate-300');
        assert.equal(metrics.thBorderBottom, 1, '.detailTableHeaderCell must have 1px glass bottom border');
        assert.equal(metrics.tdBorderBottom, 1, 'Body rows must have subtle 1px divider');
        assert.equal(metrics.tdLastBorderBottom, 0, 'Final body row must omit bottom divider');

        assert.equal(metrics.emptyLabelDisplay, 'none', 'Empty .inputLabel inside .searchFieldsInner must collapse');
        assert.equal(metrics.iconColor, 'rgb(129, 140, 248)', '.searchfields-icon must use --obs-indigo-400');
        assert.ok(metrics.iconCenterDeltaY <= 1, `.searchfields-icon must vertically center with input (delta=${metrics.iconCenterDeltaY}px)`);
        assert.ok(metrics.iconSeparated, '.searchfields-icon must sit cleanly beside .emby-input without overlap');
        assert.ok(metrics.searchInsideViewport, '.searchFieldsInner must fit cleanly inside viewport down to 320px');

        // Verify hover and focus-within row highlights on .detailTable
        await page.getByTestId('row-focus-btn').focus();
        await page.waitForFunction(() => {
          const bg = getComputedStyle(document.querySelector('[data-testid="table-row-1"] .detailTableBodyCell')).backgroundColor;
          return bg.includes('99, 102, 241');
        });
        const focusedRowBg = await page.locator('[data-testid="table-row-1"] .detailTableBodyCell').first().evaluate(el => getComputedStyle(el).backgroundColor);
        assert.ok(focusedRowBg.includes('99, 102, 241'), 'Focusing an interactive control inside a row must highlight the row');
      } finally {
        await page.close();
      }
    });
  }
}

test('Presets & accessibility: forced-colors: active and prefers-reduced-motion: reduce', async () => {
  const page = await browser.newPage({ forcedColors: 'active', reducedMotion: 'reduce' });
  try {
    await page.setContent(fixture);
    const a11y = await page.evaluate(() => {
      const table = getComputedStyle(document.querySelector('[data-testid="detail-table"]'));
      const th = getComputedStyle(document.querySelector('.detailTableHeaderCell'));
      const td = getComputedStyle(document.querySelector('.detailTableBodyCell'));
      const upNext = getComputedStyle(document.querySelector('[data-testid="upnext-preset"]'));
      const ms = getComputedStyle(document.querySelector('[data-testid="media-source-badge"]'));
      const sync = getComputedStyle(document.querySelector('[data-testid="sync-badge"]'));
      const rec = getComputedStyle(document.querySelector('[data-testid="recording-bar"]'));
      const icon = getComputedStyle(document.querySelector('[data-testid="search-icon"]'));

      return {
        tableBlur: table.backdropFilter,
        tableShadow: table.boxShadow,
        tableBg: table.backgroundColor,
        tableColor: table.color,
        thBg: th.backgroundColor,
        thColor: th.color,
        tdTransition: td.transitionDuration,
        upNextBlur: upNext.backdropFilter,
        upNextShadow: upNext.boxShadow,
        upNextTransition: upNext.transitionDuration,
        msGradient: ms.backgroundImage,
        msBg: ms.backgroundColor,
        msColor: ms.color,
        syncGradient: sync.backgroundImage,
        recGradient: rec.backgroundImage,
        iconFilter: icon.filter,
        iconTransition: icon.transitionDuration
      };
    });

    assert.equal(a11y.tableBlur, 'none');
    assert.equal(a11y.tableShadow, 'none');
    assert.notEqual(a11y.tableBg, a11y.tableColor);
    assert.notEqual(a11y.thBg, a11y.thColor);
    assert.equal(a11y.tdTransition, '0s', 'prefers-reduced-motion must disable table cell transitions');
    assert.equal(a11y.upNextBlur, 'none');
    assert.equal(a11y.upNextShadow, 'none');
    assert.equal(a11y.upNextTransition, '0.001s', 'prefers-reduced-motion must preserve 1ms transitionend hook on .upNextContainer');
    assert.equal(a11y.msGradient, 'none');
    assert.notEqual(a11y.msBg, a11y.msColor);
    assert.equal(a11y.syncGradient, 'none');
    assert.equal(a11y.recGradient, 'none');
    assert.equal(a11y.iconFilter, 'none');
    assert.equal(a11y.iconTransition, '0s');
  } finally {
    await page.close();
  }
});

const upstreamLoginStyles = `
  html, body { margin: 0; padding: 0; font-size: 16px; }
  .hide { display: none !important; }
  .flex { display: flex; }
  .align-items-center { align-items: center; }
  .justify-content-center { justify-content: center; }
  .padded-left { padding-left: 3.3%; }
  .padded-right { padding-right: 3.3%; }
  .padded-bottom-page { padding-bottom: 5em !important; }
  .standalonePage { padding-top: 4.5em !important; }
  .margin-auto-x { margin-left: auto; margin-right: auto; }
  .margin-auto-y { margin-top: auto; margin-bottom: auto; }
  .itemsContainer { display: flex; margin: 0 auto; }
  .vertical-wrap { display: flex; flex-direction: row; flex-wrap: wrap; }
  .vertical-wrap.centered { justify-content: center; }
  .card {
    background: none !important;
    border: 0;
    color: inherit !important;
    display: block;
    font-family: inherit !important;
    font-size: inherit !important;
    margin: 0;
    padding: 0;
    contain: layout style;
    cursor: pointer;
    flex-shrink: 0;
  }
  .cardBox { border: 0 solid transparent; margin: 0.6em; padding: 0 !important; position: relative; }
  .card.show-focus:not(.show-animation) .cardBox { margin: 0.4em; }
  .card.show-focus:not(.show-animation) .cardBox:not(.visualCardBox) .cardScalable {
    border: 0.5em solid transparent;
    border-radius: 0.7em;
  }
  .cardScalable { contain: layout style; position: relative; }
  .cardPadder { position: relative; }
  .cardPadder-square { contain: strict; padding-bottom: 100%; }
  .cardBox:not(.visualCardBox) .cardPadder { background-color: #242424; border-radius: 0.2em; }
  .cardContent { position: absolute; inset: 0; margin: 0 !important; padding: 0 !important; overflow: hidden; }
  .cardImageContainer {
    display: flex;
    align-items: center;
    justify-content: center;
    background-position: 50%;
    background-repeat: no-repeat;
    background-size: cover;
    border-radius: 0.2em;
    position: relative;
  }
  .cardScalable .cardImageContainer { contain: strict; height: 100%; width: 100%; }
  .cardImage { position: absolute; inset: 0; background-position: 50%; background-size: cover; }
  .defaultCardBackground { display: flex; }
  .defaultCardBackground1 { background-color: #44bae1; }
  .defaultCardBackground2 { background-color: #388e3c; }
  .cardImageIcon { font-size: 5em; margin: auto; }
  .cardFooter { padding: 0.3em 0.3em 0.5em 0.3em; position: relative; }
  .cardText { overflow: hidden; padding: 0.06em 2px; text-overflow: ellipsis; white-space: nowrap; }
  .cardTextCentered { text-align: center !important; }
  .squareCard { width: 50%; }
  @media (min-width: 31.25em) { .squareCard { width: 33.3333333333%; } }
  @media (min-width: 43.75em) { .squareCard { width: 25%; } }
  @media (min-width: 50em) { .squareCard { width: 20%; } }
  @media (min-width: 75em) { .squareCard { width: 16.6666666667%; } }
  @media (min-width: 87.5em) { .squareCard { width: 14.2857142857%; } }
  @media (min-width: 100em) { .squareCard { width: 12.5%; } }
  @media (min-width: 120em) { .squareCard { width: 11.1111111111%; } }
  @media (min-width: 131.25em) { .squareCard { width: 10%; } }
  .itemsContainer-tv > .squareCard { width: 16.6666666667%; }
  @media (min-width: 50em) { .readOnlyContent, form { max-width: 54em; } }
  .emby-input { display: block; width: 100%; box-sizing: border-box; }
  .emby-button { display: inline-flex; align-items: center; justify-content: center; width: 100%; box-sizing: border-box; }
`;

function buildLoginHtml({ direction = 'ltr', layoutClass = 'layout-desktop', tv = false, tvShowAnimation = false, userCount = 4, manual = false }) {
  const users = Array.from({ length: userCount }, (_, i) => {
    const cls = 'card squareCard scalableCard squareCard-scalable' + (tv ? (tvShowAnimation ? ' show-focus show-animation' : ' show-focus') : '');
    const hasPhoto = i % 2 === 0;
    const avatar = hasPhoto
      ? '<div class="cardImageContainer coveredImage" style="background-color:#3b82f6;"></div>'
      : `<div class="cardImage flex align-items-center justify-content-center defaultCardBackground defaultCardBackground${(i % 2) + 1}"><span class="material-icons cardImageIcon person" aria-hidden="true">person</span></div>`;
    const displayName = i === 1 ? 'AlexandriaVeryLongProfileName_2026' : `User ${i + 1}`;
    return `<button type="button" class="${cls}" data-testid="login-user-card">
      <div class="cardBox cardBox-bottompadded">
        <div class="cardScalable">
          <div class="cardPadder cardPadder-square"></div>
          <div class="cardContent" data-haspw="true" data-username="${displayName}" data-userid="u${i + 1}">
            ${avatar}
          </div>
        </div>
        <div class="cardFooter visualCardBox-cardFooter">
          <div class="cardText singleCardText cardTextCentered">${displayName}</div>
        </div>
      </div>
    </button>`;
  }).join('');

  return `<!doctype html>
  <html dir="${direction}" class="${layoutClass}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${upstreamLoginStyles}</style>
    <style>${theme}</style>
  </head>
  <body class="${layoutClass}">
    <div id="loginPage" data-role="page" class="page standalonePage backdropPage" data-backbutton="false" data-backdroptype="splashscreen">
      <div class="padded-left padded-right padded-bottom-page margin-auto-y">
        <form class="manualLoginForm margin-auto-x${manual ? '' : ' hide'}">
          <div class="padded-left padded-right flex align-items-center justify-content-center">
            <h1 class="sectionTitle">Please sign in</h1>
          </div>
          <div class="inputContainer"><input is="emby-input" type="text" id="txtManualName" required="required" /></div>
          <div class="inputContainer"><input is="emby-input" id="txtManualPassword" type="password" /></div>
          <button is="emby-button" type="submit" class="raised button-submit block"><span>Sign In</span></button>
        </form>
        <div class="visualLoginForm${manual ? ' hide' : ''}" style="text-align:center">
          <h1 style="margin-top:1em">Please sign in</h1>
          <div id="divUsers" class="itemsContainer vertical-wrap centered${tv ? ' itemsContainer-tv' : ''}">${users}</div>
        </div>
        <div class="readOnlyContent" style="margin:.5em auto 1em">
          <button is="emby-button" type="button" class="raised cancel block btnManual"><span>Manual Login</span></button>
          <button is="emby-button" type="button" class="raised cancel block btnQuick"><span>Use Quick Connect</span></button>
          <button is="emby-button" type="button" class="raised cancel block btnForgotPassword"><span>Forgot Password</span></button>
          <button is="emby-button" type="button" class="raised block btnSelectServer"><span>Change Server</span></button>
        </div>
      </div>
    </div>
  </body>
  </html>`;
}

for (const direction of ['ltr', 'rtl']) {
  test(`Login visual user cards keep generous square proportions across desktop, tablet, mobile, QHD, and 4K TV (${direction})`, async () => {
    const cases = [
      { label: 'compact-320-4u', viewport: { width: 320, height: 480 }, isMobile: true, hasTouch: true, layoutClass: 'layout-mobile', userCount: 4, minCardW: 120, minAvatarW: 100, expectedRows: 2 },
      { label: 'mobile-390-1u', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, layoutClass: 'layout-mobile', userCount: 1, minCardW: 145, minAvatarW: 125, expectedRows: 1 },
      { label: 'mobile-390-4u', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, layoutClass: 'layout-mobile', userCount: 4, minCardW: 145, minAvatarW: 125, expectedRows: 2 },
      { label: 'tablet-744-4u', viewport: { width: 744, height: 1133 }, isMobile: true, hasTouch: true, layoutClass: 'layout-mobile', userCount: 4, minCardW: 170, minAvatarW: 145 },
      { label: 'desktop-1280-4u', viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, layoutClass: 'layout-desktop', userCount: 4, minCardW: 170, minAvatarW: 145, expectedRows: 1 },
      { label: 'desktop-1440-2u', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, layoutClass: 'layout-desktop', userCount: 2, minCardW: 170, minAvatarW: 145, expectedRows: 1 },
      { label: 'desktop-1920-1u', viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, layoutClass: 'layout-desktop', userCount: 1, minCardW: 170, minAvatarW: 145, expectedRows: 1 },
      { label: 'desktop-1920-4u', viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, layoutClass: 'layout-desktop', userCount: 4, minCardW: 170, minAvatarW: 145, expectedRows: 1 },
      { label: 'desktop-1920-8u', viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, layoutClass: 'layout-desktop', userCount: 8, minCardW: 170, minAvatarW: 145, expectedRows: 2 },
      { label: 'qhd-2560-4u', viewport: { width: 2560, height: 1440 }, isMobile: false, hasTouch: false, layoutClass: 'layout-desktop', userCount: 4, minCardW: 200, minAvatarW: 170, expectedRows: 1 },
      { label: 'tv-4k-focus-4u', viewport: { width: 3840, height: 2160 }, isMobile: false, hasTouch: false, layoutClass: 'layout-tv', tv: true, tvShowAnimation: false, userCount: 4, minCardW: 300, minAvatarW: 260, expectedRows: 1 },
      { label: 'tv-4k-anim-4u', viewport: { width: 3840, height: 2160 }, isMobile: false, hasTouch: false, layoutClass: 'layout-tv', tv: true, tvShowAnimation: true, userCount: 4, minCardW: 300, minAvatarW: 260, expectedRows: 1 }
    ];

    for (const c of cases) {
      const context = await browser.newContext({ viewport: c.viewport, isMobile: c.isMobile, hasTouch: c.hasTouch });
      const page = await context.newPage();
      try {
        await page.setContent(buildLoginHtml({
          direction,
          layoutClass: c.layoutClass,
          tv: Boolean(c.tv),
          tvShowAnimation: Boolean(c.tvShowAnimation),
          userCount: c.userCount
        }));

        const m = await page.evaluate(() => {
          const viewportW = document.documentElement.clientWidth;
          const formRect = document.querySelector('.visualLoginForm').getBoundingClientRect();
          const cards = [...document.querySelectorAll('[data-testid="login-user-card"]')].map(card => {
            const cardRect = card.getBoundingClientRect();
            const box = card.querySelector('.cardBox');
            const boxRect = box.getBoundingClientRect();
            const scalable = card.querySelector('.cardScalable');
            const padder = card.querySelector('.cardPadder');
            const avatar = card.querySelector('.cardImageContainer, .cardImage');
            const avatarRect = avatar.getBoundingClientRect();
            const avatarStyle = getComputedStyle(avatar);
            const text = card.querySelector('.cardText');
            const textRect = text.getBoundingClientRect();
            const textStyle = getComputedStyle(text);
            return {
              isPhoto: avatar.classList.contains('cardImageContainer'),
              top: Math.round(cardRect.top),
              width: cardRect.width,
              avatarWidth: avatarRect.width,
              avatarHeight: avatarRect.height,
              avatarRadius: parseFloat(avatarStyle.borderTopLeftRadius),
              padderBg: getComputedStyle(padder).backgroundColor,
              scalableBorderTop: getComputedStyle(scalable).borderTopWidth,
              textColor: textStyle.color,
              textAlign: textStyle.textAlign,
              textFitsBox: textRect.width <= boxRect.width + 0.5 && text.clientWidth <= boxRect.width + 0.5
            };
          });

          const photoAvatar = cards.find(card => card.isPhoto);
          const defaultAvatar = cards.find(card => !card.isPhoto);

          return {
            viewportW,
            docOverflow: document.documentElement.scrollWidth - viewportW,
            centeredDiff: Math.abs(formRect.left - (viewportW - formRect.right)),
            formInsideViewport: formRect.left >= -0.5 && formRect.right <= viewportW + 0.5,
            rows: new Set(cards.map(card => card.top)).size,
            photoAvatarW: photoAvatar ? photoAvatar.avatarWidth : null,
            defaultAvatarW: defaultAvatar ? defaultAvatar.avatarWidth : null,
            cards
          };
        });

        assert.equal(m.docOverflow, 0, `${c.label} (${direction}): document must have zero horizontal overflow`);
        assert.ok(m.formInsideViewport, `${c.label} (${direction}): .visualLoginForm must stay within viewport`);
        assert.ok(m.centeredDiff <= 1.5, `${c.label} (${direction}): .visualLoginForm must be horizontally centered (diff=${m.centeredDiff})`);
        if (c.expectedRows) {
          assert.equal(m.rows, c.expectedRows, `${c.label} (${direction}): unexpected row wrap count`);
        }
        if (m.photoAvatarW !== null && m.defaultAvatarW !== null) {
          assert.ok(
            Math.abs(m.photoAvatarW - m.defaultAvatarW) <= 1,
            `${c.label} (${direction}): photo (${m.photoAvatarW}) and default-icon (${m.defaultAvatarW}) avatars must match size`
          );
        }

        for (const card of m.cards) {
          assert.ok(card.width >= c.minCardW, `${c.label} (${direction}): card width ${card.width}px < ${c.minCardW}px`);
          assert.ok(card.avatarWidth >= c.minAvatarW, `${c.label} (${direction}): avatar width ${card.avatarWidth}px < ${c.minAvatarW}px`);
          assert.ok(Math.abs(card.avatarWidth - card.avatarHeight) <= 1, `${c.label} (${direction}): avatar must remain 1:1 square (${card.avatarWidth}x${card.avatarHeight})`);
          assert.ok(card.avatarRadius >= 999 || card.avatarRadius >= card.avatarWidth * 0.45, `${c.label} (${direction}): avatar must stay circular`);
          assert.equal(card.padderBg, 'rgba(0, 0, 0, 0)', `${c.label} (${direction}): .cardPadder must not bleed opaque #242424 behind circular avatar`);
          assert.equal(card.scalableBorderTop, '0px', `${c.label} (${direction}): .cardScalable must clear show-focus border`);
          assert.equal(card.textColor, 'rgb(255, 255, 255)', `${c.label} (${direction}): username label must stay white`);
          assert.equal(card.textAlign, 'center', `${c.label} (${direction}): username label must be centered`);
          assert.ok(card.textFitsBox, `${c.label} (${direction}): username label must fit inside .cardBox`);
        }
      } finally {
        await context.close();
      }
    }
  });

  test(`Manual login form stays centered without horizontal overflow (${direction})`, async () => {
    for (const c of [
      { label: 'mobile-390-manual', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, layoutClass: 'layout-mobile', expectedDesktopW: false },
      { label: 'desktop-1920-manual', viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, layoutClass: 'layout-desktop', expectedDesktopW: true }
    ]) {
      const context = await browser.newContext({ viewport: c.viewport, isMobile: c.isMobile, hasTouch: c.hasTouch });
      const page = await context.newPage();
      try {
        await page.setContent(buildLoginHtml({ direction, layoutClass: c.layoutClass, userCount: 0, manual: true }));
        const m = await page.evaluate(() => {
          const viewportW = document.documentElement.clientWidth;
          const formRect = document.querySelector('.manualLoginForm').getBoundingClientRect();
          return {
            viewportW,
            docOverflow: document.documentElement.scrollWidth - viewportW,
            width: formRect.width,
            centeredDiff: Math.abs(formRect.left - (viewportW - formRect.right)),
            insideViewport: formRect.left >= -0.5 && formRect.right <= viewportW + 0.5
          };
        });

        assert.equal(m.docOverflow, 0, `${c.label} (${direction}): manual login must have zero horizontal overflow`);
        assert.ok(m.insideViewport, `${c.label} (${direction}): .manualLoginForm must stay within viewport`);
        assert.ok(m.centeredDiff <= 1.5, `${c.label} (${direction}): .manualLoginForm must stay centered (diff=${m.centeredDiff})`);
        if (c.expectedDesktopW) {
          assert.ok(m.width >= 438 && m.width <= 442, `${c.label} (${direction}): desktop .manualLoginForm should keep ~440px width (got ${m.width})`);
        }
      } finally {
        await context.close();
      }
    }
  });
}

test('Login user cards respect forced-colors: active, prefers-reduced-motion: reduce, and preview.html mock cards', async () => {
  const a11yPage = await browser.newPage({ viewport: { width: 1280, height: 800 }, forcedColors: 'active', reducedMotion: 'reduce' });
  try {
    await a11yPage.setContent(buildLoginHtml({ userCount: 4 }));
    const a11y = await a11yPage.evaluate(() => {
      const form = document.querySelector('.visualLoginForm');
      const formStyle = getComputedStyle(form);
      const afterStyle = getComputedStyle(form, '::after');
      const box = document.querySelector('[data-testid="login-user-card"] .cardBox');
      const avatar = document.querySelector('[data-testid="login-user-card"] .cardImageContainer');
      const defaultAvatar = document.querySelectorAll('[data-testid="login-user-card"]')[1].querySelector('.cardImage');
      const icon = defaultAvatar.querySelector('.cardImageIcon');
      return {
        formBlur: formStyle.backdropFilter,
        formShadow: formStyle.boxShadow,
        formBg: formStyle.backgroundColor,
        formColor: formStyle.color,
        afterDisplay: afterStyle.display,
        boxTransition: getComputedStyle(box).transitionDuration,
        avatarShadow: getComputedStyle(avatar).boxShadow,
        avatarBorderColor: getComputedStyle(avatar).borderTopColor,
        defaultBg: getComputedStyle(defaultAvatar).backgroundColor,
        iconColor: getComputedStyle(icon).color,
        iconOpacity: parseFloat(getComputedStyle(icon).opacity)
      };
    });

    assert.equal(a11y.formBlur, 'none');
    assert.equal(a11y.formShadow, 'none');
    assert.notEqual(a11y.formBg, a11y.formColor);
    assert.equal(a11y.afterDisplay, 'none');
    assert.equal(a11y.boxTransition, '0s');
    assert.equal(a11y.avatarShadow, 'none');
    assert.equal(a11y.avatarBorderColor, a11y.formColor);
    assert.equal(a11y.defaultBg, a11y.formBg);
    assert.equal(a11y.iconColor, a11y.formColor);
    assert.equal(a11y.iconOpacity, 1);
  } finally {
    await a11yPage.close();
  }

  const previewHtml = fs.readFileSync(path.join(ROOT_DIR, 'preview.html'), 'utf8')
    .replace('<link rel="stylesheet" href="obsidian.css">', `<style>${theme}</style>`);
  const previewPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await previewPage.setContent(previewHtml);
    await previewPage.evaluate(() => {
      document.querySelectorAll('.preview-view').forEach(el => el.classList.remove('active'));
      document.getElementById('loginView').classList.add('active');
    });
    const previewMetrics = await previewPage.evaluate(() => {
      const avatars = [...document.querySelectorAll('#loginView .card.squareCard .cardImageContainer')].map(el => {
        const r = el.getBoundingClientRect();
        return { width: r.width, height: r.height };
      });
      return avatars;
    });
    assert.equal(previewMetrics.length, 2);
    for (const av of previewMetrics) {
      assert.ok(av.width >= 76 && av.width <= 84, `preview.html mock avatar width should stay ~80px (got ${av.width})`);
      assert.ok(av.height >= 76 && av.height <= 84, `preview.html mock avatar height should stay ~80px (got ${av.height})`);
    }
  } finally {
    await previewPage.close();
  }
});
