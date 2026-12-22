/* Curated free-book sources. Links open in a new tab; nothing is downloaded
   or bundled by Alya's Reader. Piracy mirrors are intentionally excluded. */

import { modal, toast } from './ui.js?v=202612220137-e3b4733';
import { esc, icon } from './util.js?v=202612220137-e3b4733';
import { openDiscover } from './discover.js?v=202612220137-e3b4733';

const GROUPS = [
  {
    title: 'Public-domain libraries',
    blurb: 'Classics and older works that are free to read and keep.',
    items: [
      {
        name: 'Project Gutenberg',
        url: 'https://www.gutenberg.org',
        host: 'gutenberg.org',
        desc: 'Over 70,000 public-domain ebooks in EPUB, Kindle and plain text.',
      },
      {
        name: 'Standard Ebooks',
        url: 'https://standardebooks.org',
        host: 'standardebooks.org',
        desc: 'Carefully edited, beautifully typeset public-domain classics.',
      },
      {
        name: 'Planet eBook',
        url: 'https://www.planetebook.com',
        host: 'planetebook.com',
        desc: 'Free classic novels as clean, printable PDFs.',
      },
      {
        name: 'Internet Archive',
        url: 'https://archive.org/details/texts',
        host: 'archive.org',
        desc: 'Millions of scanned books, many available to borrow or download.',
      },
      {
        name: 'Open Library',
        url: 'https://openlibrary.org',
        host: 'openlibrary.org',
        desc: 'A catalogue of books with free borrowing and public-domain downloads.',
      },
      {
        name: 'Feedbooks',
        url: 'https://www.feedbooks.com',
        host: 'feedbooks.com',
        desc: 'Public-domain catalogue with EPUB and Kindle editions.',
      },
      {
        name: 'ManyBooks',
        url: 'https://manybooks.net',
        host: 'manybooks.net',
        desc: 'Thousands of free classics and indie titles in every major format.',
      },
      {
        name: 'PDF Books World',
        url: 'https://www.pdfbooksworld.com',
        host: 'pdfbooksworld.com',
        desc: 'Free public-domain PDF books, including illustrated classics.',
      },
    ],
  },
  {
    title: 'Free & discounted ebooks',
    blurb: 'Legal freebies, samples and low-cost deals from authors and publishers.',
    items: [
      {
        name: 'Free-eBooks.net',
        url: 'https://www.free-ebooks.net',
        host: 'free-ebooks.net',
        desc: 'Free ebooks across fiction, business, self-help and more.',
      },
      {
        name: 'BookBoon',
        url: 'https://bookboon.com',
        host: 'bookboon.com',
        desc: 'Free student and business ebooks from a publisher-backed library.',
      },
      {
        name: 'Smashwords',
        url: 'https://www.smashwords.com',
        host: 'smashwords.com',
        desc: 'Independent authors, with a large filterable free section.',
      },
      {
        name: 'Obooko',
        url: 'https://www.obooko.com',
        host: 'obooko.com',
        desc: 'Free indie ebooks in EPUB, PDF and Kindle formats.',
      },
      {
        name: 'Open Culture',
        url: 'https://www.openculture.com/free_ebooks',
        host: 'openculture.com',
        desc: 'A hand-picked directory of free ebook collections.',
      },
      {
        name: 'Elejandría',
        url: 'https://www.elejandria.com',
        host: 'elejandria.com',
        desc: 'Free public-domain literature in Spanish.',
      },
    ],
  },
  {
    title: 'Audiobooks, catalogues & deals',
    blurb: 'Find a title, follow an author, or listen instead of reading.',
    items: [
      {
        name: 'LibriVox',
        url: 'https://librivox.org',
        host: 'librivox.org',
        desc: 'Volunteer-read public-domain audiobooks, free to download. Also searchable in the reader from the Listen dock or More menu.',
      },
      {
        name: 'Audible',
        url: 'https://www.audible.com',
        host: 'audible.com',
        desc: 'Subscription audiobooks read by professional human narrators.',
      },
      {
        name: 'Goodreads',
        url: 'https://www.goodreads.com',
        host: 'goodreads.com',
        desc: 'Catalogue, reviews and reading lists — not a download store.',
      },
      {
        name: 'BookBub',
        url: 'https://www.bookbub.com',
        host: 'bookbub.com',
        desc: 'Daily ebook deals and free promotions for your favourite genres.',
      },
      {
        name: 'Google Books',
        url: 'https://books.google.com',
        host: 'books.google.com',
        desc: 'Preview and search millions of books; many older titles are full-view.',
      },
      {
        name: 'FreeComputerBooks',
        url: 'https://freecomputerbooks.com',
        host: 'freecomputerbooks.com',
        desc: 'Free programming, maths and computer-science ebooks.',
      },
    ],
  },
  {
    title: 'Borrow with a library card',
    blurb: 'Free library loans of ebooks and audiobooks, including human narration.',
    items: [
      {
        name: 'Libby',
        url: 'https://libbyapp.com',
        host: 'libbyapp.com',
        desc: 'Borrow ebooks and audiobooks from your local library with a card.',
      },
      {
        name: 'OverDrive',
        url: 'https://www.overdrive.com',
        host: 'overdrive.com',
        desc: 'Find your library’s digital collection and borrow on any device.',
      },
    ],
  },
];

const CUSTOM_LINKS_KEY = 'alya.customLinks.v1';

function loadCustomLinks() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CUSTOM_LINKS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter(link => link?.url) : [];
  } catch {
    return [];
  }
}

function saveCustomLinks(links) {
  try { localStorage.setItem(CUSTOM_LINKS_KEY, JSON.stringify(links)); } catch {}
}

export function openBookSources() {
  const body = document.createElement('div');
  body.className = 'sources';
  body.innerHTML = `
    <section class="sources-discover">
      <div>
        <strong>Browse 79,000+ free books right here</strong>
        <p>Project Gutenberg classics and LibriVox human recordings — search them in the app, add a book to your library, then read or listen.</p>
      </div>
      <button class="btn btn-primary" type="button" data-sources-discover>${icon('search')} Open Discover</button>
    </section>
    <p class="sources-intro">
      Free and legal places to find your next book. Each link opens in a new tab.
      Already downloaded a file? Use “Add a downloaded book” below.
    </p>
    ${GROUPS.map(group => `
      <section class="source-group">
        <h3>${esc(group.title)}</h3>
        <p class="source-blurb">${esc(group.blurb)}</p>
        <div class="source-grid">
          ${group.items.map(item => `
            <a class="source-card" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" data-source="${esc(item.name)}">
              <span class="source-name">${esc(item.name)}${icon('arrow-right')}</span>
              <span class="source-desc">${esc(item.desc)}</span>
              <span class="source-host">${esc(item.host)}</span>
            </a>`).join('')}
        </div>
      </section>`).join('')}
    <section class="source-group" id="customLinksGroup">
      <h3>Your links</h3>
      <p class="source-blurb">Shortcuts you add yourself. Stored only on this device; Alya’s Reader does not check or endorse them.</p>
      <div class="source-grid" id="customLinks"></div>
      <form class="custom-form" id="customLinkForm">
        <input class="input" id="customLinkName" placeholder="Name (e.g. My book site)" aria-label="Link name" autocomplete="off">
        <input class="input" id="customLinkUrl" type="url" inputmode="url" placeholder="https://example.org" aria-label="Link address" autocomplete="off" spellcheck="false">
        <button class="btn btn-sm" type="submit">${icon('plus')} Add link</button>
      </form>
      <p class="link-error" id="customLinkError" hidden></p>
    </section>
    <p class="sources-note">
      <strong>Not linked here:</strong> Library Genesis, Z-Library, Anna’s Archive,
      PDF Drive, Ocean of PDF, PDF Room and similar mirrors. They distribute
      copyrighted books without permission, so this reader does not point to them.
    </p>`;

  modal({
    eyebrow: 'Find something to read',
    title: 'Free book sources',
    subtitle: 'Public-domain classics, free-licensed books and deals — opens in a new tab.',
    body,
    wide: true,
    foot: `<div style="display:flex;align-items:center;gap:10px;width:100%;flex-wrap:wrap">
      <button class="btn btn-sm btn-primary" id="sourcesAdd">${icon('upload')} Add a downloaded book</button>
      <span class="hint" style="margin-left:auto">EPUB · PDF · DOCX · ODT · RTF · HTML · FB2 · TXT · CBZ · CBR</span>
    </div>`,
    onMount: ({ bodyEl, footEl, close }) => {
      const customBox = bodyEl.querySelector('#customLinks');
      const renderCustom = () => {
        const links = loadCustomLinks();
        if (!customBox) return;
        customBox.innerHTML = links.length
          ? links.map((link, index) => `
            <div class="source-card custom-card">
              <a class="custom-main" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer" data-custom-open>
                <span class="source-name">${esc(link.name || link.host || link.url)}${icon('arrow-right')}</span>
                <span class="source-desc">Your shortcut</span>
                <span class="source-host">${esc(link.host || '')}</span>
              </a>
              <button type="button" class="icon-btn custom-remove" data-custom-remove="${index}" aria-label="Remove link">${icon('x')}</button>
            </div>`).join('')
          : '<p class="hint">No shortcuts yet — add a favourite book site below.</p>';
        customBox.querySelectorAll('[data-custom-remove]').forEach(btn => {
          btn.addEventListener('click', () => {
            const linksNow = loadCustomLinks();
            linksNow.splice(Number(btn.dataset.customRemove), 1);
            saveCustomLinks(linksNow);
            renderCustom();
          });
        });
        customBox.querySelectorAll('[data-custom-open]').forEach(anchor => {
          anchor.addEventListener('click', () => close('source'));
        });
      };
      renderCustom();
      bodyEl.querySelector('#customLinkForm')?.addEventListener('submit', event => {
        event.preventDefault();
        const nameInput = bodyEl.querySelector('#customLinkName');
        const urlInput = bodyEl.querySelector('#customLinkUrl');
        const errorBox = bodyEl.querySelector('#customLinkError');
        const rawUrl = String(urlInput?.value || '').trim();
        let parsed = null;
        try { parsed = new URL(rawUrl); } catch {}
        if (!parsed || !['http:', 'https:'].includes(parsed.protocol)) {
          if (errorBox) { errorBox.hidden = false; errorBox.textContent = 'That does not look like a web link. Paste the full https:// address.'; }
          return;
        }
        const links = loadCustomLinks();
        if (links.some(link => link.url === parsed.href)) {
          if (errorBox) { errorBox.hidden = false; errorBox.textContent = 'That link is already in your shortcuts.'; }
          return;
        }
        links.push({
          name: String(nameInput?.value || '').trim() || parsed.host,
          url: parsed.href,
          host: parsed.host,
        });
        saveCustomLinks(links);
        if (nameInput) nameInput.value = '';
        if (urlInput) urlInput.value = '';
        if (errorBox) errorBox.hidden = true;
        renderCustom();
        toast('Shortcut added', 'ok');
      });
      bodyEl.querySelector('[data-sources-discover]')?.addEventListener('click', () => {
        close('discover');
        openDiscover();
      });
      bodyEl.querySelectorAll('.source-card').forEach(card => {
        card.addEventListener('click', () => close('source'));
      });
      footEl?.querySelector('#sourcesAdd')?.addEventListener('click', () => {
        close('add');
        document.querySelector('#fileInput')?.click();
      });
    },
  });
}
