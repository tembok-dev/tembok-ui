// Run against pnpm dev with Playwright available in the local QA environment.
// No runtime dependency or external service is required by the component library.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function verify(page) {
  page.setDefaultTimeout(5000);
  const button = name => page.getByRole('button', { name, exact:true }).first();
  await page.goto(process.env.PLAYGROUND_URL || 'http://127.0.0.1:5173/');
  await button('Overlays').click();
  await button('Toggle anchor').click();
  await page.getByText('Reading details').waitFor();
  await button('Toggle anchor').click();
  await page.getByText('Reading details').waitFor({state:'detached'});
  const wide = button('All sites');
  assert(Math.abs((await wide.boundingBox()).width - 320) < 1, 'Full-width Popover trigger fills 320px container');
  await wide.click();
  const filterPanel = page.getByRole('dialog', {name:'All sites'});
  await filterPanel.waitFor();
  await page.waitForFunction(() => {
    const trigger = document.querySelector('.tmbk-popover-root[data-full-width=true] button').getBoundingClientRect();
    const panel = document.querySelector('.tmbk-popover').getBoundingClientRect();
    return Math.abs(trigger.left - panel.left) < 2;
  });
  await page.keyboard.press('Escape');
  await filterPanel.waitFor({state:'detached'});
  await button('Tooltip').click();
  await button('Details').focus();
  await page.getByRole('tooltip').waitFor();
  assert(await button('Details').evaluate(e => e === document.activeElement));
  await page.keyboard.press('Escape');
  await page.getByRole('tooltip').waitFor({state:'detached'});
  await button('08:00').hover();
  await page.getByRole('tooltip').waitFor();
  await button('09:00').hover();
  await page.getByText('Reading at 09:00').waitFor();
  await page.getByLabel("Placement").selectOption("down");
  await page.getByLabel("Delay").selectOption("0");
  await page.mouse.move(0, 0);
  await button("Preview").focus();
  await page.getByRole("tooltip").filter({hasText:"Tooltip preview"}).waitFor();
  await page.waitForFunction(() => Array.from(document.querySelectorAll("[role=tooltip]")).some(el => el.textContent === "Tooltip preview" && el.getAttribute("data-side") === "down"));
  await page.keyboard.press("Escape");
  await page.getByLabel("Placement").selectOption("right");
  const svgMark = page.getByRole('img',{name:'Hour 8: 36 W'});
  await svgMark.focus();
  await page.waitForFunction(() => {
    const tip = document.querySelector('[role=tooltip][data-side=right]');
    const mark = document.querySelector('rect[aria-label="Hour 8: 36 W"]');
    if (!tip || !mark) return false;
    const bounds = tip.getBoundingClientRect(), anchor = mark.getBoundingClientRect();
    return bounds.left >= anchor.right && bounds.right <= innerWidth && mark.getAttribute('aria-describedby') === tip.id;
  });
  await page.keyboard.press('Escape');
  await page.getByRole('tooltip').waitFor({state:'detached'});

  await button('InputField').click();
  for (const dir of ['ltr','rtl']) {
    await page.setViewportSize({width:390,height:800});
    await page.evaluate(d => { document.documentElement.dir = d; }, dir);
    await button('Find client').click();
    const field = page.getByLabel('Search saved clients');
    await field.fill('example');
    assert(await field.evaluate(input => {
      const icon = input.parentElement.querySelector('.tmbk-input-prefix svg').getBoundingClientRect();
      const box = input.getBoundingClientRect();
      const padding = parseFloat(getComputedStyle(input).paddingInlineStart);
      return icon.width > 0 && icon.left >= box.left && icon.right <= box.right &&
        Math.abs(icon.top + icon.bottom - box.top - box.bottom) < 3 &&
        (getComputedStyle(input).direction === 'rtl' ? box.right - icon.left : icon.right - box.left) < padding;
    }), 'Search icon must stay centered inside the leading padding');
    await page.keyboard.press('Escape');
  }
  await page.evaluate(() => { document.documentElement.dir = 'ltr'; });
  await button('DataTable').click();
  const namedTable = page.getByRole('table',{name:'Schedule details'});
  assert.equal(await namedTable.getByRole('rowheader').count(),5);
  const hiddenDetails = namedTable.locator('tbody > tr[hidden]');
  assert.equal(await hiddenDetails.count(),5);
  assert(await hiddenDetails.first().evaluate(row => {
    const control = row.querySelector('button');
    control.focus();
    return getComputedStyle(row).display === 'none' && document.activeElement !== control;
  }));
  assert.equal(await namedTable.getByRole('button',{name:'Relay details'}).count(),0);
  await page.locator('tfoot').filter({hasText:'Total active schedules'}).first().getByText('62').waitFor();
  await page.getByLabel('Search table').first().fill('Sunset');
  await button('Expand Sunset / sunrise').click();
  await page.getByText('Relay details').click();
  await page.getByLabel('Unit cost').fill('25');
  await page.getByText('$25.00').waitFor();
  for (const width of [1366,390,320]) {
    await page.setViewportSize({width,height:850});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await button('Switch theme').click();
  }

  await button('Disclosure').click();
  for (const disclosure of await page.locator('.narrow-disclosure').all()) {
    assert(await disclosure.evaluate(section => {
      const trigger = section.querySelector('h3 button');
      const arrow = trigger.querySelector('.tmbk-disclosure-icon').getBoundingClientRect();
      const title = trigger.querySelector('.tmbk-disclosure-title').getBoundingClientRect();
      const button = trigger.getBoundingClientRect();
      return arrow.width > 0 && Math.abs(arrow.right - button.right) < 2 &&
        Math.abs(arrow.top - title.top) < 4 && section.scrollWidth <= section.clientWidth;
    }), 'Disclosure indicator stays at the first line at 240px');
  }
  await page.getByRole('button', {name:'Relay schedules'}).click();
  await page.locator('tfoot').getByText('62').waitFor();
  await page.setViewportSize({width:1280,height:800});
  await page.reload();
  await button('Overlays').click();
  for (const [name,selector] of [['Open modal','.tmbk-modal-panel'],['Dropdown','.tmbk-popover']]) {
    const scope = page.locator('.playground');
    await scope.evaluate(el => {el.dataset.theme = 'dark';});
    await button(name).click();
    await page.locator(selector).waitFor();
    for (const [theme,bg,fg] of [['dark','rgb(26, 26, 26)','rgb(245, 245, 245)'],['light','rgb(255, 255, 255)','rgb(41, 41, 41)']]) {
      await scope.evaluate((el,t) => {el.dataset.theme = t;}, theme);
      await page.waitForFunction(([sel,b,f]) => {
        const style = getComputedStyle(document.querySelector(sel));
        return style.backgroundColor === b && style.color === f;
      }, [selector,bg,fg]);
    }
    await page.keyboard.press('Escape');
    await page.locator(selector).waitFor({state:'detached'});
  }
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    await verify(await browser.newPage());
    console.log('PASS: tooltips, anchor, affix geometry, tables, disclosure, scoped overlays');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
