import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  NOTICE_BASE_URL,
  decodeXmlEntities,
  mergeCataloguePages,
  noticeUrl,
  parseCatalogueGml,
} from '../catalogue.mjs'

const member = (numero, nom, posList) => `
    <wfs:member>
      <ms:SCAN_F_GEOL50_CATALOG>
        <gml:boundedBy><gml:Envelope><gml:lowerCorner>0 0</gml:lowerCorner></gml:Envelope></gml:boundedBy>
        <ms:msGeometry>
          <gml:Polygon gml:id=".1" srsName="urn:ogc:def:crs:EPSG::4326">
            <gml:exterior><gml:LinearRing>
              <gml:posList srsDimension="2">${posList} </gml:posList>
            </gml:LinearRing></gml:exterior>
          </gml:Polygon>
        </ms:msGeometry>
        ${numero === null ? '' : `<ms:numero>${numero}</ms:numero>`}
        ${nom === null ? '' : `<ms:nom>${nom}</ms:nom>`}
      </ms:SCAN_F_GEOL50_CATALOG>
    </wfs:member>`

const wrap = (...members) =>
  `<wfs:FeatureCollection>${members.join('')}</wfs:FeatureCollection>`

// lat lon pairs
const RING_A = '47.0 -3.0 47.0 -2.0 48.0 -2.0 48.0 -3.0 47.0 -3.0'
const RING_B = '49.049930 3.956586 48.959930 3.956587 48.959932 3.596575 49.139931 3.596575 49.049930 3.956586'

test('decodeXmlEntities handles named and numeric entities', () => {
  assert.equal(decodeXmlEntities('ILED&#39;YEU'), "ILED'YEU")
  assert.equal(decodeXmlEntities('a&apos;b&amp;c&quot;d&lt;e&gt;f'), `a'b&c"d<e>f`)
  assert.equal(decodeXmlEntities('&#233;&#xE9;&#x41;'), 'ééA')
  assert.equal(decodeXmlEntities('&amp;#39;'), '&#39;')
})

test('parseCatalogueGml parses, pads, decodes and sorts by sheet', () => {
  const out = parseCatalogueGml(
    wrap(member(559, 'ILED&#39;YEU', RING_A), member(42, ' LONGWY ', RING_B)),
  )
  assert.deepEqual(out.map((s) => s.sheet), ['0042', '0559'])
  assert.equal(out[1].brgmName, "ILED'YEU")
  assert.equal(out[0].brgmName, 'LONGWY')
})

test('parseCatalogueGml swaps lat lon to lon lat in ring and bbox', () => {
  const [s] = parseCatalogueGml(wrap(member(559, 'X', RING_A)))
  assert.deepEqual(s.ring[0], [-3, 47])
  assert.deepEqual(s.ring[2], [-2, 48])
  assert.deepEqual(s.bbox, [-3, 47, -2, 48])
})

test('parseCatalogueGml rounds bbox to 6 decimals', () => {
  const [s] = parseCatalogueGml(
    wrap(member(1, 'X', '47.12345678 -3.12345678 47.12345678 -2.5 48.5 -2.5 47.12345678 -3.12345678')),
  )
  assert.deepEqual(s.bbox, [-3.123457, 47.123457, -2.5, 48.5])
})

test('parseCatalogueGml throws on duplicate sheet number', () => {
  assert.throws(
    () => parseCatalogueGml(wrap(member(5, 'A', RING_A), member('005', 'B', RING_B))),
    /feuille 0005: numero en double/,
  )
})

test('parseCatalogueGml throws on incomplete member', () => {
  assert.throws(() => parseCatalogueGml(wrap(member(null, 'A', RING_A))), /numero/)
  assert.throws(() => parseCatalogueGml(wrap(member(1, null, RING_A))), /nom/)
  assert.throws(() => parseCatalogueGml(wrap(member(1, 'A', ''))), /posList|geometr/i)
})

test('noticeUrl builds the BRGM notice URL', () => {
  assert.equal(NOTICE_BASE_URL, 'http://ficheinfoterre.brgm.fr/Notices/')
  assert.equal(noticeUrl('0132'), 'http://ficheinfoterre.brgm.fr/Notices/0132N.pdf')
})

const page = (n, members, attrs = '') =>
  `<?xml version="1.0"?>\n<wfs:FeatureCollection timeStamp="2026-01-01T00:00:00" numberMatched="unknown" numberReturned="${n}" next="http://x/?a=1&amp;startIndex=1000"${attrs}>\n    ${members.join('\n    ')}\n</wfs:FeatureCollection>\n`

test('mergeCataloguePages merges pages into one valid parseable GML', () => {
  const p1 = page(2, [member(1, 'A', RING_A), member(2, 'B', RING_B)])
  const p2 = page(1, [member(3, 'C', RING_A)])
  const merged = mergeCataloguePages([p1, p2])
  assert.equal(merged.match(/<wfs:FeatureCollection/g).length, 1)
  assert.equal(merged.match(/<\/wfs:FeatureCollection>/g).length, 1)
  assert.match(merged, /numberReturned="3"/)
  assert.match(merged, /numberMatched="3"/)
  assert.doesNotMatch(merged, /timeStamp|next=/)
  assert.deepEqual(parseCatalogueGml(merged).map((s) => s.sheet), ['0001', '0002', '0003'])
})

test('mergeCataloguePages rejects bad input', () => {
  assert.throws(() => mergeCataloguePages([]), /aucune page/)
  assert.throws(() => mergeCataloguePages(['<ows:ExceptionReport/>']), /FeatureCollection/)
  assert.throws(() => mergeCataloguePages([page(0, [])]), /aucun membre/)
})

test('mergeCataloguePages keeps cross-page duplicates so the parser rejects them', () => {
  const merged = mergeCataloguePages([page(1, [member(7, 'A', RING_A)]), page(1, [member(7, 'B', RING_B)])])
  assert.throws(() => parseCatalogueGml(merged), /0007: numero en double/)
})

test('parseCatalogueGml rejects empty catalogue, bad numero and short ring', () => {
  assert.throws(() => parseCatalogueGml(wrap()), /vide/)
  assert.throws(() => parseCatalogueGml(wrap(member('12345', 'A', RING_A))), /invalide/)
  assert.throws(() => parseCatalogueGml(wrap(member('1a', 'A', RING_A))), /invalide/)
  assert.throws(
    () => parseCatalogueGml(wrap(member(1, 'A', '47.0 -3.0 47.0 -2.0 48.0 -2.0'))),
    /4 paires/,
  )
})
