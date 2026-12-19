// Refresh the small, public, read-only fallback used by the static site.
import {writeFile} from 'node:fs/promises'
import {request, normalize} from './wan.mjs'

const pages = ['home','projects','square','qa','tree','topics','nav','hot','top','tools','routes','weekly']
const data = {}
for (const name of pages) {
  try {
    const result = await request(name, 0, '')
    data[name] = result
    console.log(name, result.items.length, JSON.stringify(result.items[0]).slice(0,220))
  } catch (error) {console.warn(name, error.message, error.cause?.code)}
}
if (!data.home || !data.tree || !data.projects || !data.qa || !data.square) throw Error('Missing key sources, keeping previous snapshot')
await writeFile('dist/snapshot.js', 'window.WAN_SEED = '+JSON.stringify(data).replaceAll('<','\\u003c')+';\n')

