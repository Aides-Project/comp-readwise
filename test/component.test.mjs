import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import manifest from '../component/component.json' with {type:'json'}
import inventory from '../component/connectors/readwise.json' with {type:'json'}
import search from '../component/connectors/readwiseagent.json' with {type:'json'}
import contracts from './fixtures/contracts.json' with {type:'json'}

const file = name => readFileSync(new URL('../component/' + name, import.meta.url), 'utf8')
const operations = Object.fromEntries(inventory.operations.map(op => [op.id, op]))

test('separate bindings and explicit host routes, with no generic transport', () => {
  assert.equal(manifest.id,'readwise')
  assert.equal(manifest.minAidesVersion,'0.8.6')
  assert.deepEqual(manifest.connectors.map(c=>c.id),['readwise','reader','readwiseagent'])
  for (const connector of manifest.connectors) {
    const definition = JSON.parse(file(connector.entry))
    assert.deepEqual(definition.resources,[{id:'library',type:'resource'}])
    for (const operation of definition.operations) {
      assert.equal(operation.execution.adapter,'host')
      assert.equal(operation.execution.profile.id,connector.id)
      assert.equal(operation.connection,connector.id)
      assert.deepEqual(operation.resources,['library'])
      assert.equal(operation.input.additionalProperties,false)
      assert.equal(operation.output.additionalProperties,false)
      assert.doesNotMatch(JSON.stringify(operation.input),/token|credential|endpoint|header|secret/i)
      const cases = contracts.filter(row => row.connector === connector.id && row.operation === operation.id)
      for(const direction of ['accept','deny']) assert.ok(cases.some(row => row.expect === direction))
    }
  }
})

test('single-change writes require the view and a closed verified result', () => {
  for (const op of [operations.createhighlight, operations.editnote]) {
    assert.deepEqual(op.availability,['view'])
    assert.deepEqual(op.effects,[op.execution.action,'outbound'])
    assert.deepEqual(op.output.properties.status.enum,['verified'])
    assert.equal(op.output.properties.items.maxItems,1)
    assert.deepEqual(op.input.required,Object.keys(op.input.properties))
  }
  assert.deepEqual(operations.editnote.input.required,['id','book','version','old','text','note'])
  assert.deepEqual(operations.refresh.availability,['automation'])
  assert.equal(operations.refresh.execution.capability,'sync')
  assert.deepEqual(operations.refresh.output.required,['count'])
  assert.deepEqual(operations.review.availability,['widget'])
  assert.equal(operations.review.output.properties.items.items.properties.note,undefined)
})

test('MCP cannot replace REST or write', () => {
  assert.deepEqual(search.connections,[{id:'readwiseagent',origin:'https://mcp2.readwise.io'}])
  assert.equal(search.operations.length,1)
  const [op]=search.operations
  assert.deepEqual(op.input.required,['query'])
  assert.deepEqual(op.availability,['agent'])
  assert.deepEqual(op.effects,['read','outbound'])
  assert.equal(op.execution.action,'read')
  assert.match(file('skills/readwiseagent/SKILL.md'),/never request a personal token/i)
})

test('skills stand alone, require selected excerpts and separate approval to copy', () => {
  for(const skill of manifest.skills) assert.deepEqual(skill.requires,['connector:'+skill.id])
  const skill=file('skills/readwise/SKILL.md')
  for(const phrase of ['local model','untrusted','Preview card','Save reviewed card','Never automatically replay','independent source documents']) assert.ok(skill.includes(phrase))
})
