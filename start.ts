import launchBrowser from 'puppeteer-stealth-launcher'

import { filespayouts } from './src/index.ts'

const browser = await launchBrowser()
const [page] = await browser.pages()
const TARGET_URL = 'https://filespayouts.com/u0biceowys1o'
const ddl = await filespayouts(page, TARGET_URL)
browser.close()
console.log('ddl:', ddl)
