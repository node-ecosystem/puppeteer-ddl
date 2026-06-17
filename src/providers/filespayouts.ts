import type { ElementHandle, Page } from 'puppeteer'

import interceptDDLFromRequest from '../interceptDDLFromRequest.ts'

const getDirectDownloadLink = async (page: Page, url: string) => {
  // TODO Remove after https://github.com/zorillajs/zorilla/pull/96 was merged
  // and add getfinefile.com to the list of blocked domains in the puppeteer-extra-plugin-stealth plugin
  await page.evaluateOnNewDocument(() => {
    const blockedDomains = ['getfinefile.com']
    document.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest('a')

      if (el) {
        const href = el.href.toLowerCase()
        // 1. BLOCK ADVERTISING: If the link leads to getfinefile.com, cancel everything
        if (blockedDomains.some(domain => href.includes(domain))) {
          e.preventDefault()   // Stop the browser from opening the URL
          e.stopPropagation()  // Prevent site scripts from registering the click
          return               // Exit the function immediately
        }

        // 2. DEFAULT BEHAVIOR: If it's a legitimate link, just remove the _blank
        if (el.getAttribute('target') === '_blank') {
          el.removeAttribute('target')
        }
      }
    }, { capture: true }) // 'true' to ensure we intercept the click BEFORE the site can react to it
  })

  console.log(`🌐 Go to URL: ${url}`)
  await page.goto(url, { waitUntil: 'domcontentloaded' })

  const firstButtonSelector = '#method_free'
  console.log(`⏳ Wait for selector ${firstButtonSelector}`)

  let firstButton: ElementHandle<Element>
  try {
    firstButton = (await page.waitForSelector(firstButtonSelector, { visible: true }))!
    console.log('✅ "Free Download" button is visible!')
  } catch {
    throw new Error('Failed to find the "Free Download" button')
  }

  try {
    await firstButton.click()
    console.log('✅ Clicked "Free Download" button successfully!')
  } catch {
    throw new Error('Failed to click the "Free Download" button')
  }

  try {
    await page.waitForFunction(() => {
      const input = document.querySelector('[name="cf-turnstile-response"]') as HTMLInputElement
      return input?.value?.length > 10
    }, { timeout: 15000 })
    console.log('✅ Turnstile response detected in the page!')
  } catch {
    throw new Error('Turnstile response not detected within the timeout')
  }

  const finalLinkSelector = '#downloadbtn'
  let finalButton: ElementHandle<Element>
  try {
    console.log(`⏳ Wait for selector ${finalLinkSelector}`)
    finalButton = (await page.waitForSelector(finalLinkSelector, { timeout: 11000 }))!
    console.log('✅ "Create download link" button is visible in the DOM!')
  } catch {
    throw new Error('Failed to find the "Create download link" button')
  }

  try {
    console.log('🔓 Remove the disabled attribute to bypass the timer')
    await finalButton.evaluate((btn) => {
      btn.removeAttribute('disabled') // Remove the HTML block
    })
    console.log('✅ "Create download link" button is now enabled!')
  } catch {
    throw new Error('Failed to enable the "Create download link" button')
  }

  console.log('🔍 Intercept the DDL')
  await page.setRequestInterception(true)

  try {
    console.log(`⏳ Clicking selector ${finalLinkSelector}`)
    await finalButton.click()
    console.log('✅ Clicked "Create download link" button successfully!')
  } catch {
    throw new Error('Failed to click the "Create download link" button')
  }

  try {
    const extractedDDL = await interceptDDLFromRequest(page)
    return extractedDDL
  } catch (error) {
    throw new Error(`Failed to extract DDL: ${(error as Error).message}`)
  } finally {
    await page.setRequestInterception(false)
  }
}

export default getDirectDownloadLink
