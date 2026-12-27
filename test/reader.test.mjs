import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const file = name => readFileSync(new URL('../component/' + name, import.meta.url), 'utf8')
const reader = JSON.parse(file('connectors/reader.json'))
const ops = Object.fromEntries(reader.operations.map(op => [op.id,op]))

test('Reader is independent of highlights, with no configurable endpoint or token', () => {
  assert.deepEqual(reader.connections,[{id:'reader',origin:'https://readwise.io'}])
  assert.deepEqual(reader.resources,[{id:'library',type:'resource'}])
  for (const op of reader.operations) {
    assert.equal(op.execution.adapter,'host')
    assert.equal(op.execution.version,1)
    assert.deepEqual(op.execution.profile,{id:'reader'})
    assert.equal(op.connection,'reader')
    assert.deepEqual(op.resources,['library'])
    for (const shape of [op.input,op.output]) assert.equal(shape.additionalProperties,false)
    assert.doesNotMatch(JSON.stringify(op.input),/token|header|credential|html|content|secret|endpoint/i)
    assert.ok(op.effects.includes('outbound'))
  }
})

test('Reader separates manual mutations, approved metadata reads and background counts', () => {
  assert.deepEqual(ops.documents.availability,['view','agent'])
  assert.deepEqual(ops.readerstatus.availability,['view'])
  assert.deepEqual(ops.readerrefresh.availability,['automation'])
  assert.equal(ops.readerrefresh.execution.capability,'sync')
  assert.deepEqual(ops.readerrefresh.effects,['read','outbound'])
  assert.deepEqual(ops.readerrefresh.output.required,['count'])
  assert.doesNotMatch(JSON.stringify(ops.documents.output),/notes|highlight|raw_source|html|summary/i)
  assert.deepEqual(ops.readersave.input.required,['url'])
  assert.equal(ops.readersave.output.properties.existing.type,'boolean')
  assert.deepEqual(ops.readermove.input.properties.location.enum,['later','archive'])
  for(const op of [ops.readersave, ops.readermove, ops.readerretag]) {
    assert.deepEqual(op.availability,['view'])
    assert.deepEqual(op.effects, [op===ops.readersave ? 'create':'update','outbound'])
    if (op!==ops.readersave) assert.deepEqual(op.input.required.slice(0,2),['id','version'])
  }
})

test('Reader view uses row-bound writes and leaves text and sync out of the link approval', () => {
  const view = JSON.parse(file('views/reader.json'))
  const actions = Object.fromEntries(view.actions.map(a => [a.operation,a.input]))
  assert.deepEqual(actions.readersave,{url:'$state.link'})
  for(const name of ['readerretag','readermove']) {
    assert.equal(actions[name].id,'$row.id')
    assert.equal(actions[name].version,'$row.version')
  }
  assert.deepEqual(view.dataSources.map(s => s.operation),['documents','readerstatus'])
  assert.ok(!JSON.stringify(view.dataSources).includes('$state.link'))
  const table = view.layout.find(c => c.type==='table')
  assert.equal(table.source,'documents')
  assert.ok(table.fields.includes('id') && table.fields.includes('url'))
  assert.deepEqual(table.children[1].children[0].options,['later','archive'])
  assert.match(file('skills/reader/SKILL.md'), /Never retry automatically/)
})
