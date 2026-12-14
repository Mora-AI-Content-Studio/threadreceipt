#!/usr/bin/env node
// Tells IndexNow search engines (Bing, Yandex, Seznam and others) that the sitemap's URLs changed. Run it after a
// deploy that changes what the home page says: `pnpm indexnow`. The key is public by design: IndexNow checks that
// https://<host>/<key>.txt holds it, which proves the request comes from the site's owner. A 200 or 202 means the
// request was accepted, not that anything was crawled or indexed.
const base = (process.argv[2] ?? 'https://threadreceipt.com').replace(/\/+$/, '')
const KEY = '2c702616260acf0484d47554fd2bdb54'

const keyFile = await fetch(`${base}/${KEY}.txt`)
if (keyFile.status !== 200 || (await keyFile.text()).trim() !== KEY) {
  console.error(`The key file ${base}/${KEY}.txt is not live yet; deploy first.`)
  process.exit(1)
}
const sitemap = await (await fetch(`${base}/sitemap.xml`)).text()
const urlList = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1])
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(base).host, key: KEY, keyLocation: `${base}/${KEY}.txt`, urlList }),
})
console.log(`IndexNow answered ${res.status} for ${urlList.length} URL(s): ${urlList.join(' ')}`)
process.exit(res.status === 200 || res.status === 202 ? 0 : 1)
