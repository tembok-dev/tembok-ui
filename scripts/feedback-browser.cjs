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
