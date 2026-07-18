import { test, describe } from 'node:test'
import assert from 'node:assert'
import launchBrowser from 'puppeteer-stealth-launcher'
import { filespayouts } from '../src/index.ts'

const init = async () => {
  const browser = await launchBrowser({ filters: ['getfinefile.com'] })
  const [page] = await browser.pages()
  return { browser, page }
}

describe('getDirectDownloadLink', () => {
  test('filespayouts success', async () => {
    const { browser, page } = await init()
    const TARGET_URL = 'https://filespayouts.com/u0biceowys1o'
    try {
      const ddl = await filespayouts(page, TARGET_URL)
      assert.ok(ddl.startsWith('https://filespayouts.com/dl/'), `Expected DDL to start with "https://filespayouts.com/dl/", but got: ${ddl}`)
    } finally {
      await browser.close()
    }
  })
})
