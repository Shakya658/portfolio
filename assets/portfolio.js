'use strict';

const select = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const menu = select('.menu');
menu.hidden = false;
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
document.addEventListener('focusin', e => { if (!e.target.closest('.headrow')) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const filters = select('.filters');
const projects = all('.project');
filters.hidden = false;
filters.addEventListener('click', event => {
  const selected = event.target.closest('button');
  if (!selected) return;
  const filter = selected.dataset.filter;
  for (const button of all('button', filters)) button.setAttribute('aria-pressed', button === selected);
  for (const card of projects) card.hidden = filter !== 'all' && card.dataset.category !== filter;
  select('#results').textContent = projects.filter(card => !card.hidden).length + ' projects shown';
});

function interactivePlot(plot) {
  const { labels, measures, notes } = JSON.parse(plot.dataset.chart);
  const heading = document.createElement('div');
  heading.className = 'plot-head';
  heading.innerHTML = '<span class="chart-label">Compare</span><div class="measures" role="group" aria-label="Choose measure"></div>';
  const controls = select('.measures', heading);
  plot.append(heading);
  const rows = labels.map(label => {
    const row = document.createElement('div');
    row.className = 'chart-row';
    row.innerHTML = '<span></span><div class="track" aria-hidden="true"><i class="bar"></i></div><output></output>';
    select('span', row).textContent = label;
    plot.append(row);
    return row;
  });
  const note = document.createElement('figcaption');
  note.className = 'caption';
  note.setAttribute('aria-live', 'polite');
  plot.append(note);
  const buttons = measures.map(([name], index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.addEventListener('click', () => draw(index));
    controls.append(button);
    return button;
  });
  function draw(i) {
    const [name, unit, max, values] = measures[i];
    buttons.forEach((button, j) => button.setAttribute('aria-pressed', i === j));
    const highest = Math.max(...values.filter(v => v !== null));
    rows.forEach((row, j) => {
      const value = values[j];
      row.hidden = value === null;
      if (row.hidden) return;
      const bar = select('.bar', row);
      bar.classList.toggle('best', value === highest);
      bar.style.setProperty('--n', (100 * value / max) + '%');
      const number = unit === '%' ? value.toFixed(1) + '%' : unit === 'auc' ? value.toFixed(3) :
        unit + value.toLocaleString('en-AU');
      const output = select('output', row);
      output.setAttribute('aria-label', labels[j] + ' ' + name);
      output.textContent = number;
    });
    note.textContent = notes[i];
  }
  draw(0);
  plot.hidden = false;
}

// Keep the individual case links shareable, with standard browser Back behaviour.
const reader = select('#reader');
if (typeof reader.showModal === 'function') {
  const body = select('.read-body', reader);
  const studies = new Map(all('#cases article').map(article => [article.id, article]));
  select('#cases').replaceChildren();
  let opener = null;
  function showStudy() {
    const article = studies.get(location.hash.slice(1));
    if (!article) {
      if (reader.open) reader.close();
      return;
    }
    body.replaceChildren(article);
    select('h2', article).id = 'case-title';
    select('#case-label').textContent = article.dataset.label;
    const plot = select('.plot[hidden]', article);
    if (plot) interactivePlot(plot);
    if (!reader.open) reader.showModal();
    reader.scrollTop = 0;
  }
  function dismissStudy() {
    if (history.state?.fromPortfolio) {
      history.back();
    } else {
      history.replaceState(null, '', '#work');
      reader.close();
      select('#work').scrollIntoView({behavior:'instant'});
    }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!studies.has(link.hash.slice(1))) return;
    event.preventDefault();
    opener = link;
    history.pushState({fromPortfolio:true}, '', link.hash);
    showStudy();
  });
  select('.dismiss', reader).addEventListener('click', dismissStudy);
  reader.addEventListener('cancel', e => { e.preventDefault(); dismissStudy(); });
  reader.addEventListener('click', e => { if (e.target === reader) dismissStudy(); });
  reader.addEventListener('close', () => {
    body.replaceChildren();
    if (opener && !opener.hidden) opener.focus({preventScroll:true});
    opener = null;
  });
  window.addEventListener('hashchange', showStudy);
  showStudy();
}

const copy = select('#copy-email');
const email = select('.email a');
const feedback = select('.copy-feedback');
if (navigator.clipboard?.writeText) {
  copy.hidden = false;
  let timeout;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email.textContent);
      feedback.textContent = 'Email copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = 'Email selected for copying';
    }
    clearTimeout(timeout);
    timeout = setTimeout(() => feedback.textContent = '', 2600);
  });
}

const clock = new Intl.DateTimeFormat('en-AU', {hour:'2-digit', minute:'2-digit', timeZone:'Australia/Sydney'});
function setTime() { select('#sydney').textContent = clock.format(new Date()); }
setTime();
setInterval(setTime, 15000);

