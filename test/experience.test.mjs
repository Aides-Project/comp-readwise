import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import manifest from '../component/component.json' with {type:'json'}
import en from '../component/locales/en.json' with {type:'json'}
import zh from '../component/locales/zh-Hans.json' with {type:'json'}
import preview from './fixtures/preview.json' with {type:'json'}

const load = path => JSON.parse(readFileSync(new URL('../component/' + path, import.meta.url)))
const page = load('views/highlights.json')
test('each independent connection explains the fixed library ID in both languages', () => {
  for (const locale of [en,zh]) {
    for (const {id} of manifest.connectors) {
      const hint = locale['connector.' + id + '.resourceHint']
      assert.match(hint, /\blibrary[.。]/)
      if (id === 'readwiseagent') assert.match(hint, /MCP/)
    }
  }
})

test('filters send no draft fields and note review uses a single observed row', () => {
  assert.deepEqual(page.dataSources[0].input, {
    book:'$state.book',tag:'$state.tag',page:'$state.page',before:'$state.before',after:'$state.after'
  })
  assert.deepEqual(page.dataSources[1].input,{})
  assert.deepEqual(page.actions[0].input,{title:'$state.title',text:'$state.text'})
  assert.deepEqual(page.actions[1].input,{
    id:'$row.id',book:'$row.book',text:'$row.text',version:'$row.version',old:'$row.note',note:'$state.replacement'
  })
  const editor=page.layout.find(x=>x.source==='highlights' && x.type==='list')
  assert.equal(editor.children[0].initialField,'editable')
  assert.equal(editor.children[1].visibleWhen,editor.children[0].id)
  assert.equal(editor.children[1].children[0].initialField,'note')
  for (const name of ['createhighlight','editnote']) {
    assert.ok(page.layout.some(control=>control.type==='result' && control.action===name && control.itemsKey==='items'))
  }
})

test('widget has no mutation, persistent excerpt or extra read dependency', () => {
  const widget=load(manifest.widgets[0].entry)
  assert.deepEqual(widget.actions,[])
  assert.deepEqual(widget.dataSources.map(s=>s.operation),['review'])
  assert.equal(widget.target,'highlights')
  assert.ok(manifest.views.some(v=>v.id===widget.target))
  assert.deepEqual(widget.state,{})
  assert.ok(widget.layout.flatMap(s=>s.children ?? [s]).some(s=>s.fields?.includes('asOf')))
  assert.ok(widget.layout.flatMap(s=>s.children ?? [s]).some(s=>s.fields?.includes('status')))
})

test('Daily Review previews one synthetic highlight and its check time in three sizes', () => {
  const {size,widgetPresentation} = load(manifest.widgets[0].entry)
  assert.equal(size,'medium')
  assert.equal(widgetPresentation.version,1)
  assert.deepEqual(widgetPresentation.variants,{
    small:{maxRows:1}, medium:{maxRows:3}, large:{maxRows:6}
  })
  const {rows} = widgetPresentation.sample
  assert.equal(rows.length,2)
  const [highlight,checked] = rows
  const [fixture] = preview.review.items
  for (const row of rows) {
    for (const key of Object.values(row)) assert.match(key,/^@l10n:[a-zA-Z.]+$/)
  }
  const localize = (key,locale) => locale[key.slice('@l10n:'.length)]
  assert.equal(localize(highlight.title,en),fixture.title)
  assert.equal(localize(highlight.value,en),fixture.text)
  assert.notEqual(localize(highlight.value,zh),fixture.text)
  assert.equal(checked.title,'@l10n:asOf')
  for (const locale of [en,zh]) {
    assert.equal(localize(checked.value,locale),preview.review.asOf.slice(11,16))
  }
})

test('both languages and synthetic previews cover every surface', () => {
  assert.deepEqual(Object.keys(en).sort(),Object.keys(zh).sort())
  for(const entry of [...manifest.views,...manifest.widgets]){
    const surface=load(entry.entry)
    assert.equal(surface.presentationVersion,4)
    for(const [,key] of JSON.stringify(surface).matchAll(/@l10n:([\w.-]+)/g)) {
      assert.ok(en[key]?.trim())
      assert.ok(zh[key]?.trim())
    }
    for(const source of surface.dataSources) assert.ok(preview[source.id])
    assert.equal(entry.requires.length,1)
  }
})
