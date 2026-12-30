// @ts-check
import test from 'node:test'
import assert from 'node:assert'
import { parse, parseToHtml } from '../test-lib.js'
/** @import { ParserOptions } from '../../src/markdown.js' */

test('Link', () => {
  const input = 'This is a [link](https://example.com)'
  const output = '<p>This is a <a href="https://example.com">link</a></p>'

  assert.strictEqual(parseToHtml(input), output, 'Output is valid')
})

test('Link with brackets on the same line', () => {
  const input = 'some [...] word [link](example.com)'
  const output = '<p>some [...] word <a href="example.com">link</a></p>'

  assert.strictEqual(parseToHtml(input), output, 'Output is valid')
})

test('Link with brackets on the same line', () => {
  const input = 'some [link](example.com) (...)'
  const output = '<p>some <a href="example.com">link</a> (...)</p>'

  assert.strictEqual(parseToHtml(input), output, 'Output is valid')
})

test('Link with a closing bracket inside', () => {
  const input = 'see [[1\\]](#ref1) (...)'
  const output = '<p>see <a href="#ref1">[1]</a> (...)</p>'

  assert.strictEqual(parseToHtml(input), output, 'Output is valid')
})

test('Link with callback', (t, done) => {
  const input = 'This is a [link](https://example.com)'
  /** @type {ParserOptions} */
  const opt = {
    onLink: node => {
      assert.notEqual(node, null, 'Parameter is populated')
      assert.strictEqual(node.tagName, 'A', 'Tagname is valid')
      assert.strictEqual(node.getAttribute('href'), 'https://example.com', 'href attribute is valid')
      assert.strictEqual(node.textContent, 'link', 'Content is valid')
      done()
    },
  }

  parse(input, opt)
})

test('Link in italic', () => {
  const input = 'This is *a [link](https://example.com) in italic*'
  const output = '<p>This is <em>a <a href="https://example.com">link</a> in italic</em></p>'

  assert.strictEqual(parseToHtml(input), output, 'Output is valid')
})

test('Link with allowLink flag to false', () => {
  const input = 'This is a [link](https://example.com)'
  const output = '<p>This is a [link](https://example.com)</p>'
  const opt = {
    allowLink: false,
  }

  assert.strictEqual(parseToHtml(input, opt), output, 'Output is valid')
})

test('Shortcut and full reference links can precede their definitions', () => {
  const input = `
    See [Reference Link] and [another page][nickname].

    [reference link]: https://example.org
    [nickname]: /page`
  const output = '<p>See <a href="https://example.org">Reference Link</a> and <a href="/page">another page</a>.</p>'

  assert.strictEqual(parseToHtml(input), output)
})

test('Collapsed links reuse the first matching definition', () => {
  const input = '[A  B]: /first\n[a b]: /second\n\n[A b][] and [a b]'
  const output = '<p><a href="/first">A b</a> and <a href="/first">a b</a></p>'

  assert.strictEqual(parseToHtml(input), output)
})

test('Reference links honor onLink and the optional title', () => {
  const input = '*[Read][r]*\n\n[r]: <a b> "A guide"'
  const output = '<p><em><a href="a b" title="A guide" class="ref">Read</a></em></p>'
  const opt = {
    onLink: node => {
      node.setAttribute('class', 'ref')
    },
  }

  assert.strictEqual(parseToHtml(input, opt), output)
})

test('Inline destinations take precedence and unresolved labels stay literal', () => {
  const input = '[a](/inline) [missing] [a][missing]\n\n[a]: /ref'
  const output = '<p><a href="/inline">a</a> [missing] [a][missing]</p>'

  assert.strictEqual(parseToHtml(input), output)
})

test('Reference links do not consume code or escaped brackets', () => {
  const input = '\\[a] `[a]` [a]\n\n```md\n[a]: /code\n```\n\n[a]: /real'
  const output = '<p>[a] <code>[a]</code> <a href="/real">a</a></p><pre><code>[a]: /code</code></pre>'

  assert.strictEqual(parseToHtml(input), output)
})

test('Definitions are local to one parse and respect allowLink', () => {
  const input = '[a]\n\n[a]: /here'

  assert.strictEqual(parseToHtml(input), '<p><a href="/here">a</a></p>')
  assert.strictEqual(parseToHtml('[a]'), '<p>[a]</p>')
  assert.strictEqual(parseToHtml(input, { allowLink: false }), '<p>[a]</p><p>[a]: /here</p>')
})

test('Footnotes and reference links can share a document', () => {
  const input = '[a][id][^id]\n\n[id]: /here\n[^id]: note'
  const output = '<p><a href="/here">a</a><a href="#reference1"><sup>1</sup></a></p>'
    + '<section><ol><li id="reference1">note</li></ol></section>'

  assert.strictEqual(parseToHtml(input, { allowFootnote: true }), output)
})

test('A footnote may follow a shortcut and use the same definition', () => {
  const input = '[a][^1]\n\n[a]: /here\n[^1]: See [a]'
  const output = '<p><a href="/here">a</a><a href="#reference1"><sup>1</sup></a></p>'
    + '<section><ol><li id="reference1">See <a href="/here">a</a></li></ol></section>'

  assert.strictEqual(parseToHtml(input, { allowFootnote: true }), output)
})

test('Footnote text is not a new document of link definitions', () => {
  const input = 'Note[^1]\n\n[^1]: [a]: [b](/url)'
  const output = '<p>Note<a href="#reference1"><sup>1</sup></a></p>'
    + '<section><ol><li id="reference1">[a]: <a href="/url">b</a></li></ol></section>'

  assert.strictEqual(parseToHtml(input, { allowFootnote: true }), output)
})

test('Reference images stay literal', () => {
  const input = '![alt][img] ![img]\n\n[img]: photo.jpg'

  assert.strictEqual(parseToHtml(input), '<p>![alt][img] ![img]</p>')
})

test('Reference text allows escaped closing brackets like inline links', () => {
  const input = 'See [[1\\]][ref]\n\n[ref]: #ref1'

  assert.strictEqual(parseToHtml(input), '<p>See <a href="#ref1">[1]</a></p>')
})
