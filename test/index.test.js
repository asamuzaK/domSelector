/**
 * index.test.js
 */

/* api */
import { strict as assert } from 'node:assert';
import { JSDOM } from 'jsdom';
import * as idlUtils from 'jsdom/lib/generated/idl/webidl2js-api.js';
import { afterEach, beforeEach, describe, it } from 'mocha';
import sinon from 'sinon';
import * as cssTree from 'css-tree';

/* test */
import { DOMSelector } from '../src/index.js';
import { Nwsapi } from '../src/js/nwsapi.js';
/* constants */
import { SYNTAX_ERR } from '../src/js/constant.js';

describe('DOMSelector', () => {
  const domStr = `<!doctype html>
    <html lang="en">
      <head>
      </head>
      <body>
        <div id="div0">
        </div>
        <div id="div1">
          <div id="div2">
            <ul id="ul1">
              <li id="li1" class="li">foo</li>
              <li id="li2" class="li">bar</li>
              <li id="li3" class="li"></li>
            </ul>
          </div>
          <div id="div3">
            <dl id="dl1">
              <dt id="dt1"></dt>
              <dd id="dd1" class="dd">
                <span id="span1" hidden></span>
              </dd>
              <dt id="dt2"></dt>
              <dd id="dd2" class="dd">
                <span id="span2"></span>
              </dd>
              <dt id="dt3"></dt>
              <dd id="dd3" class="dd">
                <span id="span3" hidden></span>
              </dd>
            </dl>
          </div>
          <div id="div4">
            <div id="div5" class="foo">
              <p id="p1"></p>
              <p id="p2"></p>
              <p id="p3"></p>
            </div>
            <div id="div6" class="foo bar">
              <p id="p4"></p>
              <p id="p5"></p>
              <p id="p6"></p>
            </div>
            <div id="div7" class="baz">
              <p id="p7"></p>
              <p id="p8"></p>
              <p id="p9"></p>
            </div>
          </div>
        </div>
      </body>
    </html>`;
  const domOpt = {
    runScripts: 'dangerously',
    url: 'http://localhost/#foo'
  };

  let window, document;
  beforeEach(() => {
    const dom = new JSDOM(domStr, domOpt);
    window = dom.window;
    document = dom.window.document;
  });
  afterEach(() => {
    window.close();
    window = null;
    document = null;
  });

  describe('DOMSelector', () => {
    it('should throw TypeError when window argument is missing', () => {
      assert.throws(() => new DOMSelector());
    });

    it('should initialize instance methods with window context', () => {
      const res = new DOMSelector(window);
      assert.strictEqual(res.onError, undefined, 'onError is undefined');
      assert.strictEqual(res.setup, undefined, 'setup is undefined');
      assert.strictEqual(res.find, undefined, 'find is undefined');
      assert.strictEqual(typeof res.clear, 'function', 'clear');
      assert.strictEqual(typeof res.check, 'function', 'check');
      assert.strictEqual(typeof res.matches, 'function', 'matches');
      assert.strictEqual(typeof res.closest, 'function', 'closest');
      assert.strictEqual(typeof res.querySelector, 'function', 'querySelector');
      assert.strictEqual(
        typeof res.querySelectorAll,
        'function',
        'querySelectorAll'
      );
    });

    it('should initialize instance with custom options', () => {
      const res = new DOMSelector(window, null, {
        cacheSize: 1,
        domSymbolTree: {}, // Not in use
        idlUtils: {},
        maxLength: 1
      });
      assert.strictEqual(res.onError, undefined, 'onError is undefined');
      assert.strictEqual(res.setup, undefined, 'setup is undefined');
      assert.strictEqual(res.find, undefined, 'find is undefined');
      assert.strictEqual(typeof res.clear, 'function', 'clear');
      assert.strictEqual(typeof res.check, 'function', 'check');
      assert.strictEqual(typeof res.matches, 'function', 'matches');
      assert.strictEqual(typeof res.closest, 'function', 'closest');
      assert.strictEqual(typeof res.querySelector, 'function', 'querySelector');
      assert.strictEqual(
        typeof res.querySelectorAll,
        'function',
        'querySelectorAll'
      );
    });
  });

  describe('clear', () => {
    it('should purge selector cache when clear is executed', () => {
      const domSelector = new DOMSelector(window);
      const node = document.createElement('div');
      const parent = document.getElementById('div0');
      parent.appendChild(node);
      node.setAttribute('class', 'foo');
      assert.deepEqual(domSelector.querySelector('.foo', parent), node);
      node.removeAttribute('class');
      domSelector.clear();
      assert.deepEqual(domSelector.querySelector('.foo', parent), null);
    });

    it('should purge all internal caches when force clear is true', () => {
      const domSelector = new DOMSelector(window);
      const node = document.createElement('div');
      const parent = document.getElementById('div0');
      parent.appendChild(node);
      node.setAttribute('class', 'bar');
      assert.deepEqual(domSelector.querySelector('.bar', parent), node);
      assert.strictEqual(domSelector.matches('.bar', node), true);
      node.removeAttribute('class');
      domSelector.clear(true);
      assert.deepEqual(domSelector.querySelector('.bar', parent), null);
      assert.strictEqual(domSelector.matches('.bar', node), false);
    });
  });

  describe('extractSubjects', () => {
    it('should return default subject array for invalid inputs', () => {
      const domSelector = new DOMSelector(window);
      const expected = [{ id: null, className: null, tag: null, attr: null }];
      assert.deepEqual(
        domSelector.extractSubjects(),
        expected,
        'undefined input'
      );
      assert.deepEqual(
        domSelector.extractSubjects(null),
        expected,
        'null input'
      );
      assert.deepEqual(
        domSelector.extractSubjects(123),
        expected,
        'number input'
      );
      assert.deepEqual(
        domSelector.extractSubjects(''),
        expected,
        'empty string input'
      );
    });

    it('should return default subject array when selector exceeds maxLength', () => {
      const domSelector = new DOMSelector(window, null, { maxLength: 10 });
      const expected = [{ id: null, className: null, tag: null, attr: null }];
      const res = domSelector.extractSubjects(`.${'a'.repeat(10)}`);
      assert.deepEqual(res, expected, 'too long selector');
    });

    it('should return default subject array on syntax error', () => {
      const domSelector = new DOMSelector(window);
      const expected = [{ id: null, className: null, tag: null, attr: null }];
      assert.deepEqual(
        domSelector.extractSubjects('div:('),
        expected,
        'syntax error'
      );
    });

    it('should extract single tag subject', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.extractSubjects('div');
      assert.deepEqual(
        res,
        [{ attr: null, className: null, id: null, tag: 'div' }],
        'single tag'
      );
    });

    it('should extract single class subject', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.extractSubjects('.my-class');
      assert.deepEqual(
        res,
        [{ attr: null, className: 'my-class', id: null, tag: null }],
        'single class'
      );
    });

    it('should extract single ID subject', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.extractSubjects('#my-id');
      assert.deepEqual(
        res,
        [{ attr: null, className: null, id: 'my-id', tag: null }],
        'single ID'
      );
    });

    it('should extract compound selector subjects', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.extractSubjects('div.my-class#my-id');
      assert.deepEqual(
        res,
        [{ attr: null, className: 'my-class', id: 'my-id', tag: 'div' }],
        'compound selector'
      );
    });

    it('should extract rightmost subjects from complex selector', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.extractSubjects(
        'main > section ul > li.item#li1'
      );
      assert.deepEqual(
        res,
        [{ attr: null, className: 'item', id: 'li1', tag: 'li' }],
        'rightmost subject'
      );
    });

    it('should extract subjects from selector group', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.extractSubjects('.foo, div#bar');
      assert.deepEqual(
        res,
        [
          { attr: null, className: 'foo', id: null, tag: null },
          { attr: null, className: null, id: 'bar', tag: 'div' }
        ],
        'selector group'
      );
    });

    it('should handle caseSensitive option for tag names', () => {
      const domSelector = new DOMSelector(window);
      const resDefault = domSelector.extractSubjects('DIV.my-class');
      assert.deepEqual(
        resDefault,
        [{ attr: null, className: 'my-class', id: null, tag: 'div' }],
        'case-insensitive by default'
      );
      const resSensitive = domSelector.extractSubjects('DIV.my-class', true);
      assert.deepEqual(
        resSensitive,
        [{ attr: null, className: 'my-class', id: null, tag: 'DIV' }],
        'case-sensitive when true'
      );
    });

    it('should return cached subjects on repeated call', () => {
      const domSelector = new DOMSelector(window);
      const res1 = domSelector.extractSubjects('div.foo');
      const res2 = domSelector.extractSubjects('div.foo');
      assert.deepEqual(res1, res2, 'equal content');
      assert.notStrictEqual(res1, res2, 'returns cloned array instance');
    });
  });

  describe('supports', () => {
    it('should return false for non-string input parameters', () => {
      const domSelector = new DOMSelector(window, document);
      assert.strictEqual(domSelector.supports(null), false, 'null');
      assert.strictEqual(domSelector.supports(123), false, 'number');
      assert.strictEqual(domSelector.supports({}), false, 'object');
    });

    it('should return false for too long selector', () => {
      const domSelector = new DOMSelector(window, null, {
        maxLength: 10
      });
      const res = domSelector.supports(`.${'a'.repeat(10)}`);
      assert.strictEqual(res, false, 'result');
    });

    it('should return true for supported simple selector strings', () => {
      const domSelector = new DOMSelector(window, document);
      assert.strictEqual(domSelector.supports('.foo'), true, 'class selector');
      assert.strictEqual(domSelector.supports('#bar'), true, 'id selector');
      assert.strictEqual(domSelector.supports('div > p'), true, 'combinator');
    });

    it('should evaluate complex selectors via AST fallback path', () => {
      const domSelector = new DOMSelector(window, document);
      assert.strictEqual(
        domSelector.supports(':has(.foo)'),
        true,
        ':has() pseudo-class'
      );
      assert.strictEqual(
        domSelector.supports(':is(div, p)'),
        true,
        ':is() pseudo-class'
      );
    });

    it('should return false for unsupported pseudo-class via AST', () => {
      const domSelector = new DOMSelector(window, document);
      assert.strictEqual(
        domSelector.supports(':unknown-pseudo'),
        false,
        'unknown pseudo-class'
      );
      assert.strictEqual(
        domSelector.supports('::before'),
        false,
        'pseudo-element'
      );
    });

    it('should return false on syntax error during AST parsing', () => {
      const domSelector = new DOMSelector(window, document);
      assert.strictEqual(
        domSelector.supports('div:('),
        false,
        'syntax error 1'
      );
      assert.strictEqual(domSelector.supports('++'), false, 'syntax error 2');
    });

    it('should return cached support validation result on retry', () => {
      const domSelector = new DOMSelector(window, document);
      assert.strictEqual(
        domSelector.supports(':has(.foo)'),
        true,
        'first call'
      );
      assert.strictEqual(
        domSelector.supports(':has(.foo)'),
        true,
        'cached call'
      );
      assert.strictEqual(
        domSelector.supports('div:('),
        false,
        'invalid first call'
      );
      assert.strictEqual(
        domSelector.supports('div:('),
        false,
        'invalid cached call'
      );
    });
  });

  describe('check', () => {
    it('should include TypeError when arguments are undefined', () => {
      const domSelector = new DOMSelector(window);
      const { ast, error, match, pseudoElement } = domSelector.check();
      assert.deepEqual(ast, null, 'ast');
      assert.strictEqual(error instanceof window.TypeError, true, 'error');
      assert.strictEqual(error.message, 'Unexpected type Undefined', 'message');
      assert.strictEqual(match, false, 'match');
      assert.strictEqual(pseudoElement, null, 'pseudoElement');
    });

    it('should include DOMException when selector is not parsable', () => {
      const domSelector = new DOMSelector(window);
      const { ast, error, match, pseudoElement } = domSelector.check(
        1,
        document.documentElement
      );
      assert.deepEqual(ast, null, 'ast');
      assert.strictEqual(error instanceof window.DOMException, true, 'error');
      assert.strictEqual(error.name, 'SyntaxError', 'name');
      assert.strictEqual(error.message, 'Invalid selector 1', 'message');
      assert.strictEqual(match, false, 'match');
      assert.strictEqual(pseudoElement, null, 'pseudoElement');
    });

    it('should include RangeError when selector is too long', () => {
      const domSelector = new DOMSelector(window, null, {
        maxLength: 10
      });
      const { ast, error, match, pseudoElement } = domSelector.check(
        `.${'a'.repeat(10)}`,
        document.documentElement
      );
      assert.deepEqual(ast, null, 'ast');
      assert.strictEqual(error instanceof window.RangeError, true, 'error');
      assert.strictEqual(
        error.message,
        'Selector exceeds maximum allowed length of 10.',
        'message'
      );
      assert.strictEqual(match, false, 'match');
      assert.strictEqual(pseudoElement, null, 'pseudoElement');
    });

    it('should not throw TypeError when target node is not Element', () => {
      const domSelector = new DOMSelector(window);
      const { ast, error, match, pseudoElement } = domSelector.check(
        null,
        document
      );
      assert.deepEqual(ast, null, 'ast');
      assert.strictEqual(error instanceof window.TypeError, true, 'error');
      assert.strictEqual(error.message, 'Unexpected node #document', 'message');
      assert.strictEqual(match, false, 'match');
      assert.strictEqual(pseudoElement, null, 'pseudoElement');
    });

    it('should include AST when target node is not Element', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.check('.foo', document, { requireAst: true });
      assert.deepEqual(
        res.ast,
        cssTree.parse('.foo', {
          context: 'selectorList'
        }),
        'ast'
      );
      assert.strictEqual(res.error instanceof window.TypeError, true, 'error');
      assert.strictEqual(
        res.error.message,
        'Unexpected node #document',
        'message'
      );
      assert.strictEqual(res.match, false, 'match');
      assert.strictEqual(res.pseudoElement, null, 'pseudoElement');
      const res2 = domSelector.check('.foo', document, { requireAst: true });
      assert.deepEqual(
        res2.ast,
        cssTree.parse('.foo', {
          context: 'selectorList'
        }),
        'ast'
      );
      assert.strictEqual(res2.error instanceof window.TypeError, true, 'error');
      assert.strictEqual(
        res2.error.message,
        'Unexpected node #document',
        'message'
      );
      assert.strictEqual(res2.match, false, 'match');
      assert.strictEqual(res2.pseudoElement, null, 'pseudoElement');
    });

    it('should match simple tag selector and cache parse AST', () => {
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.check('li', node);
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('li', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: null
        },
        'result'
      );

      const res2 = domSelector.check('li', node);
      assert.deepEqual(
        res2,
        {
          ast: cssTree.parse('li', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: null
        },
        'result'
      );
    });

    it('should not match simple tag selector but parse AST', () => {
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.check('dd', node, { requireAst: true });
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('dd', {
            context: 'selectorList'
          }),
          error: null,
          match: false,
          pseudoElement: null
        },
        'result'
      );

      const res2 = domSelector.check('dd', node, { requireAst: true });
      assert.deepEqual(
        res2,
        {
          ast: cssTree.parse('dd', {
            context: 'selectorList'
          }),
          error: null,
          match: false,
          pseudoElement: null
        },
        'result'
      );
    });

    it('should match selector with pseudo-element ::before', () => {
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.check('li::before', node);
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('li::before', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: '::before'
        },
        'result'
      );
    });

    it('should handle null selector string as literal tag name', () => {
      const node = document.createElement(null);
      const res = new DOMSelector(window).check(null, node);
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('null', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: null
        },
        'result'
      );
    });

    it('should safely handle invalid selector without throwing', () => {
      const res = new DOMSelector(window).check('[foo=bar baz]', document.body);
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('[foo=bar baz]', {
            context: 'selectorList'
          }),
          error: new DOMException(
            'Invalid selector [foo=bar baz]',
            'SyntaxError'
          ),
          match: false,
          pseudoElement: null
        },
        'result'
      );
    });

    it('should handle invalid selector with pseudo-element', () => {
      const res = new DOMSelector(window).check(
        '[foo=bar baz]::before',
        document.body
      );
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('[foo=bar baz]::before', {
            context: 'selectorList'
          }),
          error: new DOMException(
            'Invalid selector [foo=bar baz]',
            'SyntaxError'
          ),
          match: false,
          pseudoElement: '::before'
        },
        'result'
      );
    });

    it('should match complex negation selector on target node', () => {
      const div = document.createElement('div');
      div.id = 'main';
      const p1 = document.createElement('p');
      p1.id = 'p1-1';
      p1.classList.add('foo');
      p1.textContent = 'Foo';
      const p2 = document.createElement('p');
      p2.id = 'p1-2';
      p2.textContent = 'Bar';
      div.appendChild(p1);
      div.appendChild(p2);
      const parent = document.getElementById('div0');
      parent.appendChild(div);
      const domSelector = new DOMSelector(window);
      const res = domSelector.check('#main p:not(.foo)', p2);
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('#main p:not(.foo)', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: null
        },
        'result'
      );
    });

    it('should match complex nested :is() structural selector', () => {
      const domSelector = new DOMSelector(window);
      const node = document.getElementById('li3');
      const res = domSelector.check(
        ':is(ol > li:is(:only-child, :last-child), ul > li:is(:only-child, :last-child))',
        node
      );
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse(
            ':is(ol > li:is(:only-child, :last-child), ul > li:is(:only-child, :last-child))',
            {
              context: 'selectorList'
            }
          ),
          error: null,
          match: true,
          pseudoElement: null
        },
        'result'
      );
    });

    it('should return false match when structural parent fails', () => {
      const domSelector = new DOMSelector(window);
      const node = document.getElementById('li3');
      const res = domSelector.check(
        'ol > li:is(:only-child, :last-child)',
        node
      );
      assert.deepEqual(
        res,
        {
          ast: null,
          error: null,
          match: false,
          pseudoElement: null
        },
        'result'
      );
    });

    it('should invoke custom idlUtils wrapperForImpl during check', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      node._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.check('li', node);
      delete node._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('li', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: null
        },
        'result'
      );
    });

    it('should invoke idlUtils wrapper with pseudo-element', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      node._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.check('li::before', node);
      delete node._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('li::before', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: '::before'
        },
        'result'
      );
    });

    it('should return false match for unknown pseudo-class', () => {
      const res = new DOMSelector(window).check(
        ':unknown-pseudo',
        document.body
      );
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse(':unknown-pseudo', {
            context: 'selectorList'
          }),
          error: null,
          match: false,
          pseudoElement: null
        },
        'result'
      );
    });

    it('should match universal selector * on element node', () => {
      const node = document.createElement('div');
      const domSelector = new DOMSelector(window);
      const res = domSelector.check('*', node);
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('*', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: null
        },
        'result'
      );
    });

    it('should match wildcard namespaced universal selector *|*', () => {
      const node = document.createElement('div');
      const domSelector = new DOMSelector(window);
      const res = domSelector.check('*|*', node);
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('*|*', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: null
        },
        'result'
      );
    });
  });

  describe('matches', () => {
    it('should not keep the result of nested :scope for the next node', () => {
      const domSelector = new DOMSelector(window);
      const div0 = document.getElementById('div0');
      div0.innerHTML = '<ul id="ul1"><li id="li1"><b id="b1"></b></li></ul>';
      const [ul, li, b] = ['ul1', 'li1', 'b1'].map(id =>
        document.getElementById(id)
      );
      for (const node of [b, li, ul]) {
        assert.strictEqual(domSelector.matches(':is(:scope)', node), true);
        assert.strictEqual(domSelector.matches(':not(:scope)', node), false);
        assert.strictEqual(
          domSelector.closest('li:is(:scope)', node),
          node === li ? li : null
        );
      }
      assert.deepEqual(domSelector.querySelectorAll(':is(:scope)', ul), []);
      assert.deepEqual(domSelector.querySelectorAll(':not(:scope)', ul), [
        li,
        b
      ]);
      assert.deepEqual(domSelector.querySelectorAll(':not(:scope)', li), [b]);
    });

    for (const [selector, attribute] of [
      ['#null', 'id'],
      ['.null', 'class']
    ]) {
      it(`should require an attribute for ${selector} selectors`, () => {
        const node = document.createElement('div');
        document.body.appendChild(node);
        const domSelector = new DOMSelector(window);
        assert.strictEqual(domSelector.matches(selector, node), false);
        node.setAttribute(attribute, '');
        domSelector.clear();
        assert.strictEqual(domSelector.matches(selector, node), false);
        node.setAttribute(attribute, 'null');
        domSelector.clear();
        assert.strictEqual(domSelector.matches(selector, node), true);
      });
    }

    it('should match combinators in the same way as querySelectorAll()', () => {
      const { window: win } = new JSDOM(`
        <p class="a"></p>
        <main><div><section><i class="b"></i></section></div></main>`);
      const domSelector = new DOMSelector(win);
      const node = win.document.querySelector('.b');
      for (const selector of ['body > * > * .b', '.a + * > * .b']) {
        assert.deepEqual(
          domSelector.querySelectorAll(selector, win.document),
          [node],
          `querySelectorAll ${selector}`
        );
        assert.strictEqual(
          domSelector.matches(selector, node),
          true,
          `matches ${selector}`
        );
        assert.strictEqual(
          domSelector.closest(selector, node),
          node,
          `closest ${selector}`
        );
      }
    });

    it('should throw for selectors that break the grammar', () => {
      const domSelector = new DOMSelector(window);
      const node = document.body;
      for (const selector of [
        '[class]body',
        'body*',
        ':not(> p)',
        'body:nth-of-type(1 of .foo)'
      ]) {
        for (const func of ['matches', 'closest', 'querySelectorAll']) {
          assert.throws(
            () => domSelector[func](selector, node),
            { name: 'SyntaxError' },
            `${func} ${selector}`
          );
        }
        assert.strictEqual(domSelector.supports(selector), false, selector);
      }
    });

    it('should throw DOMException for invalid selector', () => {
      const domSelector = new DOMSelector(window);
      assert.throws(
        () => domSelector.matches(1, document.documentElement),
        e => {
          assert.strictEqual(e instanceof window.DOMException, true, 'error');
          assert.strictEqual(e.name, 'SyntaxError', 'name');
          assert.strictEqual(e.message, 'Invalid selector 1', 'message');
          return true;
        }
      );
    });

    it('should throw RangeError for too long selector', () => {
      const domSelector = new DOMSelector(window, null, {
        maxLength: 10
      });
      assert.throws(
        () =>
          domSelector.matches(`.${'a'.repeat(10)}`, document.documentElement),
        e => {
          assert.strictEqual(e instanceof window.RangeError, true, 'error');
          assert.strictEqual(
            e.message,
            'Selector exceeds maximum allowed length of 10.',
            'message'
          );
          return true;
        }
      );
    });

    it('should return false for too long selector', () => {
      const domSelector = new DOMSelector(window, null, {
        maxLength: 10
      });
      const res = domSelector.matches(
        `.${'a'.repeat(10)}`,
        document.documentElement,
        {
          noexcept: true
        }
      );
      assert.strictEqual(res, false, 'result');
    });

    it('should throw DOMException for invalid equality selectors', () => {
      const node = document.createElement('div');
      node.setAttribute('data-testid', 'target');
      document.body.appendChild(node);
      const selectors = [
        '[data-testid="target" z]',
        '[data-testid="target"] garbage|node',
        '[data-testid="target"]:not(',
        '[data-testid="target"],'
      ];
      const domSelector = new DOMSelector(window);
      for (const selector of selectors) {
        assert.throws(
          () => domSelector.matches(selector, node),
          e => {
            assert.strictEqual(
              e instanceof window.DOMException,
              true,
              'instance'
            );
            assert.strictEqual(e.name, SYNTAX_ERR, 'name');
            return true;
          }
        );
      }
    });

    it('should throw TypeError when selector argument is omitted', () => {
      assert.throws(
        () => new DOMSelector(window).matches(),
        window.TypeError,
        'Unexpected type Undefined'
      );
    });

    it('should throw TypeError when target node is document', () => {
      assert.throws(
        () => new DOMSelector(window).matches(null, document),
        window.TypeError,
        'Unexpected node #document'
      );
    });

    it('should return true matching null selector with null tag', () => {
      const node = document.createElement(null);
      const res = new DOMSelector(window).matches(null, node);
      assert.strictEqual(res, true, 'result');
    });

    it('should return false matching null selector against div', () => {
      const node = document.createElement('div');
      const res = new DOMSelector(window).matches(null, node);
      assert.strictEqual(res, false, 'result');
    });

    it('should return true for undefined selector on undefined tag', () => {
      const node = document.createElement(undefined);
      const res = new DOMSelector(window).matches(undefined, node);
      assert.strictEqual(res, true, 'result');
    });

    it('should return false for undefined selector on div element', () => {
      const node = document.createElement('div');
      const res = new DOMSelector(window).matches(undefined, node);
      assert.strictEqual(res, false, 'result');
    });

    it('should throw TypeError for matches on document node', () => {
      assert.throws(
        () => new DOMSelector(window).matches('body', document),
        window.TypeError,
        'Unexpected node #document'
      );
    });

    it('should throw DOMException for empty string selector', () => {
      assert.throws(
        () => new DOMSelector(window).matches('', document.body),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(e.message, 'Invalid selector ', 'message');
          return true;
        }
      );
    });

    it('should throw DOMException for invalid attribute selector', () => {
      assert.throws(
        () => new DOMSelector(window).matches('[foo=bar baz]', document.body),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(
            e.message,
            'Invalid selector [foo=bar baz]',
            'message'
          );
          return true;
        }
      );
    });

    it('should output console warning for unsupported selector', () => {
      const stubWarn = sinon.stub(console, 'warn');
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('li:blank', node, {
        warn: true
      });
      const { called } = stubWarn;
      stubWarn.restore();
      assert.strictEqual(called, true, 'warn');
      assert.strictEqual(res, false, 'result');
    });

    it('should return true for matching simple tag selector', () => {
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('li', node);
      assert.strictEqual(res, true, 'result');

      const res2 = domSelector.matches('li', node);
      assert.strictEqual(res2, true, 'result');
    });

    it('should return true for matching direct child combinator', () => {
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('ul > li', node);
      assert.strictEqual(res, true, 'result');
    });

    it('should return true for matching ID selector string', () => {
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('#li2', node);
      assert.strictEqual(res, true, 'result');
    });

    it('should return true when nth-child calculation matches', () => {
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('ul > li:nth-child(2n)', node);
      assert.strictEqual(res, true, 'result');
    });

    it('should return false when nth-child calculation fails', () => {
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('ul > li:nth-child(2n+1)', node);
      assert.strictEqual(res, false, 'result');
    });

    it('should match An+B keywords and n case-insensitively', () => {
      const li1 = document.getElementById('li1');
      const li2 = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      assert.strictEqual(domSelector.matches('li:nth-child(ODD)', li1), true);
      assert.strictEqual(domSelector.matches('li:nth-child(Odd)', li2), false);
      assert.strictEqual(domSelector.matches('li:nth-child(EVEN)', li2), true);
      assert.strictEqual(domSelector.matches('li:nth-child(2N+1)', li1), true);
      assert.strictEqual(domSelector.matches('li:nth-child(2N+1)', li2), false);
      assert.strictEqual(domSelector.matches('li:nth-child(N)', li2), true);
    });

    it('should match pseudo-class names case-insensitively', () => {
      const div2 = document.getElementById('div2');
      const domSelector = new DOMSelector(window);
      assert.strictEqual(
        domSelector.matches(':ROOT', document.documentElement),
        true
      );
      assert.strictEqual(domSelector.matches('div:HAS(> ul)', div2), true);
    });

    it('should match An+B with whitespace after the sign of B', () => {
      const li1 = document.getElementById('li1');
      const li2 = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      assert.strictEqual(domSelector.matches('li:nth-child(2n- 1)', li1), true);
      assert.strictEqual(
        domSelector.matches('li:nth-child(2n- 1)', li2),
        false
      );
      assert.strictEqual(domSelector.matches('li:nth-child(n+ 2)', li2), true);
    });

    it('should match :nth-child() with complex selector in of S', () => {
      const p2 = document.getElementById('p2');
      const p3 = document.getElementById('p3');
      const dd2 = document.getElementById('dd2');
      const domSelector = new DOMSelector(window);
      assert.strictEqual(
        domSelector.matches(':nth-child(2 of .foo > p)', p2),
        true
      );
      assert.strictEqual(
        domSelector.matches(':nth-child(2 of .foo > p)', p3),
        false
      );
      assert.strictEqual(
        domSelector.matches(':nth-child(2 of dt ~ dd)', dd2),
        true
      );
      assert.strictEqual(
        domSelector.matches(':nth-last-child(1 of p + p)', p3),
        true
      );
    });

    it('should return true for matching descendant selector', () => {
      const div = document.createElement('div');
      div.id = 'main';
      const p1 = document.createElement('p');
      p1.id = 'p1-1';
      p1.classList.add('foo');
      p1.textContent = 'Foo';
      const p2 = document.createElement('p');
      p2.id = 'p1-2';
      p2.textContent = 'Bar';
      div.appendChild(p1);
      div.appendChild(p2);
      const parent = document.getElementById('div0');
      parent.appendChild(div);
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('#main p', p1);
      assert.strictEqual(res, true, 'result');
    });

    it('should return true for matching negation pseudo-class', () => {
      const div = document.createElement('div');
      div.id = 'main';
      const p1 = document.createElement('p');
      p1.id = 'p1-1';
      p1.classList.add('foo');
      p1.textContent = 'Foo';
      const p2 = document.createElement('p');
      p2.id = 'p1-2';
      p2.textContent = 'Bar';
      div.appendChild(p1);
      div.appendChild(p2);
      const parent = document.getElementById('div0');
      parent.appendChild(div);
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('#main p:not(.foo)', p2);
      assert.strictEqual(res, true, 'result');
    });

    it('should return true for matching complex nested :is()', () => {
      const domSelector = new DOMSelector(window);
      const node = document.getElementById('li3');
      const res = domSelector.matches(
        ':is(ol > li:is(:only-child, :last-child), ul > li:is(:only-child, :last-child))',
        node
      );
      assert.strictEqual(res, true, 'result');
    });

    it('should wrap node using idlUtils when matches succeeds', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      node._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.matches('li', node);
      delete node._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(res, true, 'result');
    });

    it('should use Fast Path with jsdom implementation nodes', () => {
      const node = document.getElementById('li2');
      const documentImpl = idlUtils.implForWrapper(document);
      const nodeImpl = idlUtils.implForWrapper(node);
      // The Finder fallback walks parentNode while resolving the root.
      const parentNodeGetter = sinon.spy(node, 'parentNode', ['get']);
      const domSelector = new DOMSelector(window, documentImpl, {
        idlUtils
      });
      const res = domSelector.matches('li', nodeImpl);
      const parentNodeCallCount = parentNodeGetter.get.callCount;
      parentNodeGetter.get.restore();
      assert.strictEqual(parentNodeCallCount, 0, 'Fast Path');
      assert.strictEqual(res, true, 'result');
    });

    it('should return false for pseudo-element via matches()', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      node._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.matches('li::before', node);
      delete node._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.strictEqual(res, false, 'result');
    });

    it('should return false for invalid selector with noexcept', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('[foo=bar baz]', document.body, {
        noexcept: true
      });
      assert.strictEqual(res, false, 'result');
    });

    it('should return false for empty selector with noexcept', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('', document.body, {
        noexcept: true
      });
      assert.strictEqual(res, false, 'result');
    });

    it('should return true for universal selector matching node', () => {
      const node = document.createElement('div');
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('*', node);
      assert.strictEqual(res, true, 'result');
    });

    it('should return true for wildcard namespaced universal', () => {
      const node = document.createElement('div');
      const domSelector = new DOMSelector(window);
      const res = domSelector.matches('*|*', node);
      assert.strictEqual(res, true, 'result');
    });

    it('should not match :host() compound without a shadow root', () => {
      const node = document.createElement('div');
      document.body.appendChild(node);
      const domSelector = new DOMSelector(window);
      assert.strictEqual(domSelector.matches(':host(div):host', node), false);
    });
  });

  describe('closest', () => {
    for (const [selector, attribute] of [
      ['#null', 'id'],
      ['.null', 'class']
    ]) {
      it(`should require an attribute for ${selector} selectors`, () => {
        const parent = document.createElement('div');
        const node = document.createElement('span');
        parent.setAttribute(attribute, 'null');
        parent.appendChild(node);
        document.body.appendChild(parent);
        const domSelector = new DOMSelector(window);
        assert.strictEqual(domSelector.closest(selector, node), parent);
        parent.removeAttribute(attribute);
        domSelector.clear();
        assert.strictEqual(domSelector.closest(selector, node), null);
        node.setAttribute(attribute, 'null');
        domSelector.clear();
        assert.strictEqual(domSelector.closest(selector, node), node);
      });
    }

    it('should throw DOMException for invalid selector', () => {
      const domSelector = new DOMSelector(window);
      assert.throws(
        () => domSelector.closest(1, document.documentElement),
        e => {
          assert.strictEqual(e instanceof window.DOMException, true, 'error');
          assert.strictEqual(e.name, 'SyntaxError', 'name');
          assert.strictEqual(e.message, 'Invalid selector 1', 'message');
          return true;
        }
      );
    });

    it('should throw RangeError for too long selector', () => {
      const domSelector = new DOMSelector(window, null, {
        maxLength: 10
      });
      assert.throws(
        () =>
          domSelector.closest(`.${'a'.repeat(10)}`, document.documentElement),
        e => {
          assert.strictEqual(e instanceof window.RangeError, true, 'error');
          assert.strictEqual(
            e.message,
            'Selector exceeds maximum allowed length of 10.',
            'message'
          );
          return true;
        }
      );
    });

    it('should return null for too long selector', () => {
      const domSelector = new DOMSelector(window, null, {
        maxLength: 10
      });
      const res = domSelector.closest(
        `.${'a'.repeat(10)}`,
        document.documentElement,
        {
          noexcept: true
        }
      );
      assert.strictEqual(res, null, 'result');
    });

    it('should find the nearest attribute match after mutations', () => {
      document.body.innerHTML = `
        <div id="outer" data-rootownerid>
          <div id="inner" data-rootownerid data-active>
            <span id="target"></span>
          </div>
        </div>`;
      const outer = document.getElementById('outer');
      const inner = document.getElementById('inner');
      const target = document.getElementById('target');
      const domSelector = new DOMSelector(window);
      assert.strictEqual(
        domSelector.closest('[data-rootownerid]', target),
        inner
      );
      assert.strictEqual(
        domSelector.closest('[data-rootownerid][data-active]', target),
        inner
      );
      assert.strictEqual(
        domSelector.closest('#outer, [data-rootownerid]', target),
        inner
      );
      inner.removeAttribute('data-rootownerid');
      domSelector.clear();
      assert.strictEqual(
        domSelector.closest('[data-rootownerid]', target),
        outer
      );
      target.setAttribute('data-rootownerid', '');
      domSelector.clear();
      assert.strictEqual(
        domSelector.closest('[data-rootownerid]', target),
        target
      );
      assert.strictEqual(domSelector.closest('[data-missing]', target), null);
    });

    for (const context of ['document', 'detached', 'shadow']) {
      it(`should keep searching for complex closest selectors in ${context}`, () => {
        const container = document.createElement('section');
        container.setAttribute('data-group', '');
        container.innerHTML = `
          <div data-owner>
            <div>
              <div data-owner><span></span></div>
            </div>
          </div>`;
        if (context === 'document') {
          document.body.appendChild(container);
        } else if (context === 'shadow') {
          const host = document.createElement('div');
          document.body.appendChild(host);
          host.attachShadow({ mode: 'open' }).appendChild(container);
        }
        const target = container.querySelector('span');
        const domSelector = new DOMSelector(window);
        assert.strictEqual(
          domSelector.closest('[data-owner]', target),
          target.parentElement
        );
        assert.strictEqual(
          domSelector.closest('[data-group] > [data-owner]', target),
          container.firstElementChild
        );
      });
    }

    it('should not return the shadow root from a detached shadow tree', () => {
      const host = document.createElement('div');
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = '<div><span></span></div>';
      const span = root.firstElementChild.firstElementChild;
      const domSelector = new DOMSelector(window);
      assert.strictEqual(domSelector.closest(':not(:first-child)', span), null);
    });

    it('should not return the shadow root for :host selectors', () => {
      const host = document.createElement('div');
      host.id = 'host';
      document.body.appendChild(host);
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = '<div><span></span></div>';
      const div = root.firstElementChild;
      const span = div.firstElementChild;
      const domSelector = new DOMSelector(window);
      for (const selector of [
        ':host',
        ':host(*)',
        ':host(#host)',
        ':host:host',
        ':host-context(body)',
        ':is(:host)',
        ':host:has(span)'
      ]) {
        assert.strictEqual(domSelector.closest(selector, span), null, selector);
      }
      assert.strictEqual(domSelector.closest(':host > div', span), div);
    });

    it('should throw DOMException for invalid equality selectors', () => {
      const node = document.createElement('div');
      node.setAttribute('data-testid', 'target');
      document.body.appendChild(node);
      const selectors = [
        '[data-testid="target" z]',
        '[data-testid="target"] garbage|node',
        '[data-testid="target"]:not(',
        '[data-testid="target"],'
      ];
      const domSelector = new DOMSelector(window);
      for (const selector of selectors) {
        assert.throws(
          () => domSelector.closest(selector, node),
          e => {
            assert.strictEqual(
              e instanceof window.DOMException,
              true,
              'instance'
            );
            assert.strictEqual(e.name, SYNTAX_ERR, 'name');
            return true;
          }
        );
      }
    });

    it('should throw TypeError when arguments are omitted', () => {
      assert.throws(
        () => new DOMSelector(window).closest(null),
        window.TypeError,
        'Unexpected type Undefined'
      );
    });

    it('should throw TypeError when closest target is document', () => {
      assert.throws(
        () => new DOMSelector(window).closest('body', document),
        window.TypeError,
        'Unexpected node #document'
      );
    });

    it('should throw DOMException for invalid closest selector', () => {
      assert.throws(
        () =>
          new DOMSelector(window).closest(
            '[foo=bar baz]',
            document.getElementById('div0')
          ),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(
            e.message,
            'Invalid selector [foo=bar baz]',
            'message'
          );
          return true;
        }
      );
    });

    it('should output console warning for unsupported closest', () => {
      const stubWarn = sinon.stub(console, 'warn');
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.closest('ul:blank', node, {
        warn: true
      });
      const { called } = stubWarn;
      stubWarn.restore();
      assert.strictEqual(called, true, 'warn');
      assert.deepEqual(res, null, 'result');
    });

    it('should find closest ancestor element matching tag', () => {
      const node = document.getElementById('li2');
      const target = document.getElementById('div2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.closest('div', node);
      assert.deepEqual(res, target, 'result');

      const res2 = domSelector.closest('div', node);
      assert.deepEqual(res2, target, 'result');
    });

    it('should find closest ancestor matching child combinator', () => {
      const node = document.getElementById('li2');
      const target = document.getElementById('div1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.closest('body > div', node);
      assert.deepEqual(res, target, 'result');
    });

    it('should return null when no ancestor matches selector', () => {
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.closest('dl', node);
      assert.deepEqual(res, null, 'result');
    });

    it('should find closest ancestor matching :has(:scope)', () => {
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.closest(':has(:scope)', node);
      assert.deepEqual(res, document.getElementById('ul1'), 'result');
    });

    it('should find closest ancestor matching nth-child of', () => {
      const ul = document.createElement('ul');
      const l1 = document.createElement('li');
      const l2 = document.createElement('li');
      const l3 = document.createElement('li');
      const l4 = document.createElement('li');
      const l5 = document.createElement('li');
      const l6 = document.createElement('li');
      const l7 = document.createElement('li');
      const l8 = document.createElement('li');
      const l9 = document.createElement('li');
      const l10 = document.createElement('li');
      const p1 = document.createElement('p');
      const p2 = document.createElement('p');
      const p3 = document.createElement('p');
      const p4 = document.createElement('p');
      const p5 = document.createElement('p');
      const p6 = document.createElement('p');
      const p7 = document.createElement('p');
      const p8 = document.createElement('p');
      const p9 = document.createElement('p');
      const p10 = document.createElement('p');
      l1.id = 'l1';
      l2.id = 'l2';
      l3.id = 'l3';
      l4.id = 'l4';
      l5.id = 'l5';
      l6.id = 'l6';
      l7.id = 'l7';
      l8.id = 'l8';
      l9.id = 'l9';
      l10.id = 'l10';
      l2.classList.add('noted');
      l4.classList.add('noted');
      l7.classList.add('noted');
      l10.classList.add('noted');
      l1.appendChild(p1);
      ul.appendChild(l1);
      l2.appendChild(p2);
      ul.appendChild(l2);
      l3.appendChild(p3);
      ul.appendChild(l3);
      l4.appendChild(p4);
      ul.appendChild(l4);
      l5.appendChild(p5);
      ul.appendChild(l5);
      l6.appendChild(p6);
      ul.appendChild(l6);
      l7.appendChild(p7);
      ul.appendChild(l7);
      l8.appendChild(p8);
      ul.appendChild(l8);
      l9.appendChild(p9);
      ul.appendChild(l9);
      l10.appendChild(p10);
      ul.appendChild(l10);
      const parent = document.getElementById('div0');
      parent.appendChild(ul);
      const res = new DOMSelector(window).closest(
        ':nth-child(2n+1 of .noted)',
        p7
      );
      assert.deepEqual(res, l7, 'result');
    });

    it('should find closest ancestor for nth-last-child of', () => {
      const ul = document.createElement('ul');
      const l1 = document.createElement('li');
      const l2 = document.createElement('li');
      const l3 = document.createElement('li');
      const l4 = document.createElement('li');
      const l5 = document.createElement('li');
      const l6 = document.createElement('li');
      const l7 = document.createElement('li');
      const l8 = document.createElement('li');
      const l9 = document.createElement('li');
      const l10 = document.createElement('li');
      const p1 = document.createElement('p');
      const p2 = document.createElement('p');
      const p3 = document.createElement('p');
      const p4 = document.createElement('p');
      const p5 = document.createElement('p');
      const p6 = document.createElement('p');
      const p7 = document.createElement('p');
      const p8 = document.createElement('p');
      const p9 = document.createElement('p');
      const p10 = document.createElement('p');
      l1.id = 'l1';
      l2.id = 'l2';
      l3.id = 'l3';
      l4.id = 'l4';
      l5.id = 'l5';
      l6.id = 'l6';
      l7.id = 'l7';
      l8.id = 'l8';
      l9.id = 'l9';
      l10.id = 'l10';
      l2.classList.add('noted');
      l4.classList.add('noted');
      l7.classList.add('noted');
      l10.classList.add('noted');
      l1.appendChild(p1);
      ul.appendChild(l1);
      l2.appendChild(p2);
      ul.appendChild(l2);
      l3.appendChild(p3);
      ul.appendChild(l3);
      l4.appendChild(p4);
      ul.appendChild(l4);
      l5.appendChild(p5);
      ul.appendChild(l5);
      l6.appendChild(p6);
      ul.appendChild(l6);
      l7.appendChild(p7);
      ul.appendChild(l7);
      l8.appendChild(p8);
      ul.appendChild(l8);
      l9.appendChild(p9);
      ul.appendChild(l9);
      l10.appendChild(p10);
      ul.appendChild(l10);
      const parent = document.getElementById('div0');
      parent.appendChild(ul);
      const res = new DOMSelector(window).closest(
        ':nth-last-child(2n+3 of .noted)',
        p4
      );
      assert.deepEqual(res, l4, 'result');
    });

    it('should match current node if it fits closest :is()', () => {
      const domSelector = new DOMSelector(window);
      const node = document.getElementById('li3');
      const res = domSelector.closest(
        ':is(ol > li:is(:only-child, :last-child), ul > li:is(:only-child, :last-child))',
        node
      );
      assert.deepEqual(res, node, 'result');
    });

    it('should wrap closest result node using idlUtils', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      node._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.closest('li', node);
      delete node._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(res, node, 'result');
    });

    it('should return null for pseudo-element in closest()', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      node._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.closest('li::before', node);
      delete node._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(res, null, 'result');
    });

    it('should return current node for universal selector *', () => {
      const node = document.createElement('div');
      const domSelector = new DOMSelector(window);
      const res = domSelector.closest('*', node);
      assert.deepEqual(res, node, 'result');
    });

    it('should return current node for wildcard universal *|*', () => {
      const node = document.createElement('div');
      const domSelector = new DOMSelector(window);
      const res = domSelector.closest('*|*', node);
      assert.deepEqual(res, node, 'result');
    });
  });

  describe('querySelector', () => {
    it('should throw DOMException for invalid selector', () => {
      const domSelector = new DOMSelector(window);
      assert.throws(
        () => domSelector.querySelector(1, document.documentElement),
        e => {
          assert.strictEqual(e instanceof window.DOMException, true, 'error');
          assert.strictEqual(e.name, 'SyntaxError', 'name');
          assert.strictEqual(e.message, 'Invalid selector 1', 'message');
          return true;
        }
      );
    });

    it('should throw RangeError for too long selector', () => {
      const domSelector = new DOMSelector(window, null, {
        maxLength: 10
      });
      assert.throws(
        () =>
          domSelector.querySelector(
            `.${'a'.repeat(10)}`,
            document.documentElement
          ),
        e => {
          assert.strictEqual(e instanceof window.RangeError, true, 'error');
          assert.strictEqual(
            e.message,
            'Selector exceeds maximum allowed length of 10.',
            'message'
          );
          return true;
        }
      );
    });

    it('should return null for too long selector', () => {
      const domSelector = new DOMSelector(window, null, {
        maxLength: 10
      });
      const res = domSelector.querySelector(
        `.${'a'.repeat(10)}`,
        document.documentElement,
        {
          noexcept: true
        }
      );
      assert.strictEqual(res, null, 'result');
    });

    it('should throw DOMException for invalid equality selectors', () => {
      const node = document.createElement('div');
      node.setAttribute('data-testid', 'target');
      document.body.appendChild(node);
      const selectors = [
        '[data-testid="target" z]',
        '[data-testid="target"] garbage|node',
        '[data-testid="target"]:not(',
        '[data-testid="target"],'
      ];
      const domSelector = new DOMSelector(window);
      for (const selector of selectors) {
        assert.throws(
          () => domSelector.querySelector(selector, document),
          e => {
            assert.strictEqual(
              e instanceof window.DOMException,
              true,
              'instance'
            );
            assert.strictEqual(e.name, SYNTAX_ERR, 'name');
            return true;
          }
        );
      }
    });
    it('should throw TypeError when querySelector args missing', () => {
      assert.throws(
        () => new DOMSelector(window).querySelector(),
        window.TypeError,
        'Unexpected type Undefined'
      );
    });

    it('should throw DOMException for invalid querySelector', () => {
      assert.throws(
        () => new DOMSelector(window).querySelector('[foo=bar baz]', document),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(
            e.message,
            'Invalid selector [foo=bar baz]',
            'message'
          );
          return true;
        }
      );
    });

    it('should output console warning for unsupported query', () => {
      const stubWarn = sinon.stub(console, 'warn');
      const node = document.getElementById('div1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('dt:blank', node, {
        warn: true
      });
      const { called } = stubWarn;
      stubWarn.restore();
      assert.strictEqual(called, true, 'warn');
      assert.deepEqual(res, null, 'result');
    });

    it('should query single descendant matching ID selector', () => {
      const node = document.getElementById('div1');
      const target = document.getElementById('dt1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('#dt1', node);
      assert.deepEqual(res, target, 'result');
    });

    it('should query exact ID attributes in document and element contexts', () => {
      const root = document.getElementById('div1');
      const target = document.getElementById('dt1');
      target.id = 'base-ui-«r1»-label';
      const domSelector = new DOMSelector(window);
      const selector = '[id="base-ui-«r1»-label"]';
      assert.strictEqual(domSelector.querySelector(selector, document), target);
      assert.strictEqual(domSelector.querySelector(selector, root), target);

      target.id = 'updated';
      assert.strictEqual(domSelector.querySelector(selector, document), null);
      assert.strictEqual(
        domSelector.querySelector('[id="updated"]', document),
        target
      );
    });

    it('should handle duplicate IDs in element contexts', () => {
      const outside = document.createElement('div');
      outside.id = 'duplicate';
      const root = document.createElement('div');
      const inside = root.appendChild(document.createElement('span'));
      inside.id = 'duplicate';
      document.body.append(outside, root);
      const domSelector = new DOMSelector(window);
      assert.strictEqual(
        domSelector.querySelector('[id="duplicate"]', root),
        inside,
        'first document match is outside the context'
      );

      root.id = 'context';
      const child = root.appendChild(document.createElement('span'));
      child.id = 'context';
      assert.strictEqual(
        domSelector.querySelector('[id="context"]', root),
        child,
        'context cannot select itself'
      );
    });

    it('should query exact ID attributes outside the document tree', () => {
      const detached = document.createElement('div');
      const detachedTarget = detached.appendChild(
        document.createElement('span')
      );
      detachedTarget.id = 'detached';
      const domSelector = new DOMSelector(window);
      assert.strictEqual(
        domSelector.querySelector('[id="detached"]', detached),
        detachedTarget,
        'result'
      );
    });

    it('should defer exact ID selectors that require CSS parsing', () => {
      const target = document.body.appendChild(document.createElement('div'));
      const domSelector = new DOMSelector(window);

      const cases = [
        ['', '[id=""]'],
        ['quote"value', '[id="quote\\"value"]']
      ];
      for (const [id, selector] of cases) {
        target.id = id;
        assert.strictEqual(
          domSelector.querySelector(selector, document),
          target
        );
      }
    });

    it('should only match exact ID attributes in the null namespace', () => {
      const namespaced = document.createElement('div');
      namespaced.setAttributeNS('urn:test', 'x:id', 'target');
      const nonLowercase = document.createElement('div');
      nonLowercase.setAttributeNS(null, 'ID', 'non-lowercase');
      document.body.append(namespaced, nonLowercase);
      const domSelector = new DOMSelector(window);
      assert.strictEqual(
        domSelector.querySelector('[id="target"]', document),
        null,
        'namespaced attribute'
      );
      assert.strictEqual(
        domSelector.querySelector('[id="non-lowercase"]', document),
        null,
        'non-lowercase attribute'
      );

      const target = document.body.appendChild(
        document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      );
      target.id = 'target';
      assert.strictEqual(
        domSelector.querySelector('[id="target"]', document),
        target,
        'null-namespace attribute'
      );

      const xmlDocument = new window.DOMParser().parseFromString(
        '<root><target id="case-sensitive"/></root>',
        'text/xml'
      );
      assert.strictEqual(
        domSelector.querySelector('[id="case-sensitive"]', xmlDocument),
        xmlDocument.documentElement.firstElementChild,
        'XML document'
      );
    });

    it('should query exact ID attributes after adoption', () => {
      const target = document.body.appendChild(document.createElement('div'));
      target.id = 'adopted';
      const domSelector = new DOMSelector(window);
      const otherDocument = document.implementation.createHTMLDocument();
      otherDocument.body.appendChild(target);
      assert.strictEqual(
        domSelector.querySelector('[id="adopted"]', document),
        null,
        'old document'
      );
      assert.strictEqual(
        domSelector.querySelector('[id="adopted"]', otherDocument),
        target,
        'new document'
      );
    });

    // FIXME
    it('should wrap querySelector result node with idlUtils', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('div1');
      node._ownerDocument = document;
      const target = document.getElementById('dt1');
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.querySelector('[id="dt1"]', node);
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(res, target, 'result');
    });

    it('should query first descendant element matching tag', () => {
      const node = document.getElementById('div1');
      const target = document.getElementById('dt1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('dt', node);
      assert.deepEqual(res, target, 'result');
    });

    it('should query first matching element from document root', () => {
      const target = document.getElementById('dt1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('dt', document);
      assert.deepEqual(res, target, 'result');
    });

    it('should return null when no element matches selector', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('ol', document);
      assert.deepEqual(res, null, 'result');
    });

    it('should query first child element for universal *', () => {
      const refPoint = document.getElementById('dl1');
      const target = document.getElementById('dt1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('*', refPoint);
      assert.deepEqual(res, target, 'result');
    });

    it('should query element matching ancestor body chain', () => {
      const refPoint = document.getElementById('dl1');
      const target = document.getElementById('dt1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('body #dt1', refPoint);
      assert.deepEqual(res, target, 'result');
    });

    it('should query first element matching class selector', () => {
      const target = document.getElementById('li1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('.li', document);
      assert.deepEqual(res, target, 'result');
    });

    it('should query shadow DOM child matching :host div', () => {
      const node = document.createElement('div');
      const parent = document.getElementById('div0');
      parent.appendChild(node);
      const root = node.attachShadow({ mode: 'open' });
      root.innerHTML = '<div></div><div></div>';
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector(':host div', root);
      assert.deepEqual(res, root.firstElementChild, 'result');
    });

    it('should query shadow child matching :host div + div', () => {
      const node = document.createElement('div');
      const parent = document.getElementById('div0');
      parent.appendChild(node);
      const root = node.attachShadow({ mode: 'open' });
      root.innerHTML = '<div></div><div></div>';
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector(':host div + div', root);
      assert.deepEqual(res, root.lastElementChild, 'result');
    });

    it('should query element matching adjacent + last-child', () => {
      const node1 = document.createElement('div');
      const node2 = document.createElement('div');
      const node3 = document.createElement('div');
      const node4 = document.createElement('div');
      const node5 = document.createElement('div');
      const parent = document.getElementById('div0');
      node1.id = 'node1';
      node1.classList.add('foo');
      node2.id = 'node2';
      node2.classList.add('foo');
      node3.id = 'node3';
      node3.classList.add('foo');
      node4.id = 'node4';
      node4.classList.add('foo');
      node5.id = 'node5';
      node5.classList.add('foo');
      parent.appendChild(node1);
      parent.appendChild(node2);
      parent.appendChild(node3);
      parent.appendChild(node4);
      parent.appendChild(node5);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector(
        '.foo + .foo + .foo:last-child',
        parent
      );
      assert.deepEqual(res, node5, 'result');
    });

    it('should query element matching adjacent + nth-child of', () => {
      const node1 = document.createElement('div');
      const node2 = document.createElement('div');
      const node3 = document.createElement('div');
      const node4 = document.createElement('div');
      const node5 = document.createElement('div');
      const parent = document.getElementById('div0');
      node1.id = 'node1';
      node1.classList.add('foo');
      node2.id = 'node2';
      node2.classList.add('foo');
      node3.id = 'node3';
      node3.classList.add('foo');
      node4.id = 'node4';
      node4.classList.add('foo');
      node5.id = 'node5';
      node5.classList.add('foo');
      parent.appendChild(node1);
      parent.appendChild(node2);
      parent.appendChild(node3);
      parent.appendChild(node4);
      parent.appendChild(node5);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector(
        '.foo + .foo + .foo:nth-child(5 of .foo)',
        parent
      );
      assert.deepEqual(res, node5, 'result');
    });

    it('should query element matching general sibling ~', () => {
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('li ~ li', document);
      assert.deepEqual(res, node, 'result');
    });

    it('should query element matching case-insensitive attr', () => {
      const node = document.createElement('div');
      const child = document.createElement('div');
      child.classList.add('foo');
      child.setAttribute('data-bar', 'Baz');
      node.appendChild(child);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('.foo[data-bar=baz i]', node);
      assert.deepEqual(res, child, 'result');
    });

    it('should query first element matching :nth-child(even)', () => {
      const node = document.getElementById('ul1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector(':nth-child(even)', node);
      assert.deepEqual(res, document.getElementById('li2'), 'result');
    });

    it('should query first element matching :nth-child(EVEN)', () => {
      const node = document.getElementById('ul1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector(':nth-child(EVEN)', node);
      assert.deepEqual(res, document.getElementById('li2'), 'result');
    });

    it('should query first element matching :nth-last-of-type(Odd)', () => {
      const node = document.getElementById('ul1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('li:nth-last-of-type(Odd)', node);
      assert.deepEqual(res, document.getElementById('li1'), 'result');
    });

    it('should query element matching complex :is() list', () => {
      const domSelector = new DOMSelector(window);
      const parent = document.getElementById('div1');
      const node = document.getElementById('ul1');
      const res = domSelector.querySelector(
        ':is(ol:is(:only-child, :last-child), ul:is(:only-child, :last-child))',
        parent
      );
      assert.deepEqual(res, node, 'result');
    });

    it('should query element matching adjacent sibling + ID', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      const parent = node.parentNode;
      parent._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.querySelector('li + #li2', parent);
      delete parent._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(res, node, 'result');
    });

    it('should query element with CSS comment in combinator', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      const parent = node.parentNode;
      parent._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.querySelector('li + /* comment */ #li2', parent);
      delete parent._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(res, node, 'result');
    });

    it('should return null for pseudo-element in querySelector', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      const parent = node.parentNode;
      parent._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.querySelector('#li2::before', parent);
      delete parent._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(res, null, 'result');
    });

    it('should query element using Fast Path with idlUtils', () => {
      const wrapperForImpl = sinon.stub();
      wrapperForImpl.callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      const domSelector = new DOMSelector(window, document, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.querySelector('[id="li2"]', document);
      assert.strictEqual(wrapperForImpl.callCount, i + 2, 'called');
      assert.deepEqual(res, node, 'result');
    });

    it('should query via Fast Path with wrapped idlUtils node', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const idlUtils = { wrapperForImpl };
      const target = document.getElementById('dt1');
      const domSelector = new DOMSelector(window, document, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.querySelector('[id="dt1"]', document);
      assert.strictEqual(
        wrapperForImpl.callCount,
        2,
        'wrapperForImpl should be called twice'
      );
      assert.deepEqual(res, target, 'result');
    });

    it('should query via Fast Path with raw node without idlUtils', () => {
      const target = document.getElementById('dt1');
      const domSelector = new DOMSelector(window, document);
      const res = domSelector.querySelector('[id="dt1"]', document);
      assert.deepEqual(res, target, 'result');
    });

    it('should query first document child for universal selector', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('*', document);
      assert.deepEqual(res, document.firstElementChild, 'result');
    });

    it('should return root element for universal query on document', () => {
      const domSelector = new DOMSelector(window);
      const doc = document.implementation.createDocument(
        'http://www.w3.org/1999/xhtml',
        'html',
        null
      );
      const res = domSelector.querySelector('*', doc);
      assert.strictEqual(res === null, false, 'res is non null');
      assert.strictEqual(res.nodeType, 1, 'node type is Element');
      assert.strictEqual(res.localName, 'html', 'local name is HTML');
    });

    it('should query first document child for universal selector', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector(' * ', document);
      assert.deepEqual(res, document.firstElementChild, 'result');
    });

    it('should query first element child for universal selector', () => {
      const node = document.createElement('div');
      const child1 = document.createElement('span');
      const child2 = document.createElement('p');
      node.appendChild(child1);
      node.appendChild(child2);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('*', node);
      assert.deepEqual(res, child1, 'result');
    });

    it('should query first element child for universal selector', () => {
      const node = document.createElement('div');
      const child1 = document.createElement('span');
      const child2 = document.createElement('p');
      node.appendChild(child1);
      node.appendChild(child2);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector(' * ', node);
      assert.deepEqual(res, child1, 'result');
    });

    it('should query first child for wildcard namespaced *|*', () => {
      const node = document.createElement('div');
      const child = document.createElement('span');
      node.appendChild(child);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('*|*', node);
      assert.deepEqual(res, child, 'result');
    });

    it('should query first child for wildcard namespaced *|*', () => {
      const node = document.createElement('div');
      const child = document.createElement('span');
      node.appendChild(child);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector(' *|* ', node);
      assert.deepEqual(res, child, 'result');
    });

    it('should return null for universal query on empty element', () => {
      const node = document.createElement('div');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('*', node);
      assert.deepEqual(res, null, 'result');
    });

    it('should query first element child for universal selector', () => {
      const node = document.createDocumentFragment();
      const child1 = document.createElement('span');
      const child2 = document.createElement('p');
      node.appendChild(child1);
      node.appendChild(child2);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('*', node);
      assert.deepEqual(res, child1, 'result');
    });

    it('should query first element child for universal selector', () => {
      const node = document.createDocumentFragment();
      const child1 = document.createElement('span');
      const child2 = document.createElement('p');
      node.appendChild(child1);
      node.appendChild(child2);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector(' * ', node);
      assert.deepEqual(res, child1, 'result');
    });

    it('should query first child for wildcard namespaced *|*', () => {
      const node = document.createDocumentFragment();
      const child = document.createElement('span');
      node.appendChild(child);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('*|*', node);
      assert.deepEqual(res, child, 'result');
    });

    it('should query first child for wildcard namespaced *|*', () => {
      const node = document.createDocumentFragment();
      const child = document.createElement('span');
      node.appendChild(child);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector(' *|* ', node);
      assert.deepEqual(res, child, 'result');
    });

    it('should return null for universal query on empty element', () => {
      const node = document.createDocumentFragment();
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelector('*', node);
      assert.deepEqual(res, null, 'result');
    });
  });

  describe('querySelectorAll', () => {
    it('should match ancestors outside of the element', () => {
      const domSelector = new DOMSelector(window);
      const ul1 = document.getElementById('ul1');
      const lis = [...ul1.children];
      for (const selector of [
        '#div2 > ul > *',
        'body ul > li',
        'div > ul > *',
        'div ul *',
        'div:first-child > ul > li',
        ':is(div) > ul > *',
        'ul > *'
      ]) {
        assert.deepEqual(
          domSelector.querySelectorAll(selector, ul1),
          lis,
          selector
        );
        assert.strictEqual(
          domSelector.querySelector(selector, ul1),
          lis[0],
          selector
        );
      }
      assert.deepEqual(domSelector.querySelectorAll('dl > ul > *', ul1), []);
      assert.strictEqual(domSelector.querySelector('dl > ul > *', ul1), null);
    });

    it('should match siblings of ancestors outside of the element', () => {
      const domSelector = new DOMSelector(window);
      const dl1 = document.getElementById('dl1');
      assert.deepEqual(
        domSelector.querySelectorAll('#div2 + div > dl > *', dl1),
        [...dl1.children]
      );
      assert.deepEqual(
        domSelector.querySelectorAll('#div4 ~ div > dl > *', dl1),
        []
      );
    });

    it('should match the root of a disconnected tree', () => {
      const domSelector = new DOMSelector(window);
      const div = document.createElement('div');
      div.append(document.createElement('p'), document.createElement('p'));
      const items = [...div.children];
      assert.deepEqual(domSelector.querySelectorAll('div > *', div), items);
      assert.strictEqual(domSelector.querySelector('div > *', div), items[0]);
    });

    it('should not match controls barred from constraint validation as valid or invalid', () => {
      const div0 = document.getElementById('div0');
      div0.innerHTML = `<form id="form">
          <fieldset id="fs" disabled>
            <legend><input id="legendInput" required value="foo"></legend>
            <input id="input" required><textarea id="textarea" required></textarea>
          </fieldset>
          <input id="readonly" required readonly>
          <input id="hidden" type="hidden" required>
          <button id="button" type="button"></button>
          <datalist><input id="datalistInput" required></datalist>
          <output id="output"></output>
        </form>`;
      const form = document.getElementById('form');
      const fs = document.getElementById('fs');
      const legendInput = document.getElementById('legendInput');
      const input = document.getElementById('input');
      const textarea = document.getElementById('textarea');
      const domSelector = new DOMSelector(window);
      assert.deepEqual(domSelector.querySelectorAll(':valid', div0), [
        form,
        fs,
        legendInput
      ]);
      assert.deepEqual(domSelector.querySelectorAll(':invalid', div0), []);
      assert.strictEqual(domSelector.querySelector(':invalid', div0), null);
      assert.strictEqual(domSelector.matches(':valid', input), false);
      assert.strictEqual(domSelector.matches(':invalid', textarea), false);
      assert.strictEqual(domSelector.closest(':invalid', input), null);
      assert.strictEqual(domSelector.closest(':valid', input), fs);
    });

    it('should match :invalid on form owning an invalid control elsewhere', () => {
      const div0 = document.getElementById('div0');
      div0.innerHTML = `<form id="form1"><textarea required readonly></textarea>
          <button id="button" commandfor="dialog" command="show-modal"></button>
        </form>
        <form id="form2"><input id="input" required form="form1"></form>
        <dialog id="dialog"></dialog>`;
      const form1 = document.getElementById('form1');
      const form2 = document.getElementById('form2');
      const button = document.getElementById('button');
      const input = document.getElementById('input');
      button.setCustomValidity('foo');
      const domSelector = new DOMSelector(window);
      assert.deepEqual(domSelector.querySelectorAll(':invalid', div0), [
        form1,
        input
      ]);
      assert.strictEqual(domSelector.matches(':valid', form2), true);
      assert.strictEqual(domSelector.closest(':invalid', button), form1);
    });

    it('should not match controls in disabled fieldset as read-write or in range', () => {
      const div0 = document.getElementById('div0');
      div0.innerHTML = `<fieldset id="fs" disabled>
          <legend><input id="legendInput"></legend>
          <input id="input"><textarea id="textarea"></textarea>
          <input id="number1" type="number" min="1" max="5" value="3">
          <input id="number2" type="number" min="1" max="5" value="9">
        </fieldset>`;
      const legendInput = document.getElementById('legendInput');
      const input = document.getElementById('input');
      const textarea = document.getElementById('textarea');
      const number1 = document.getElementById('number1');
      const number2 = document.getElementById('number2');
      const domSelector = new DOMSelector(window);
      assert.deepEqual(domSelector.querySelectorAll('#fs :read-write', div0), [
        legendInput
      ]);
      assert.deepEqual(
        domSelector.querySelectorAll('#fs :read-only:not(legend)', div0),
        [input, textarea, number1, number2]
      );
      assert.deepEqual(domSelector.querySelectorAll('#fs :in-range', div0), []);
      assert.deepEqual(
        domSelector.querySelectorAll('#fs :out-of-range', div0),
        []
      );
      assert.strictEqual(domSelector.matches(':read-write', input), false);
      assert.strictEqual(domSelector.matches(':read-only', textarea), true);
      assert.strictEqual(domSelector.closest(':read-write', input), null);
      assert.strictEqual(
        domSelector.closest(':read-write', legendInput),
        legendInput
      );
    });

    it('should not match range pseudo-classes on non-HTML input elements', () => {
      const div0 = document.getElementById('div0');
      const svgInput = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'input'
      );
      const nullInput = document.createElementNS(null, 'input');
      for (const node of [svgInput, nullInput]) {
        node.setAttribute('type', 'number');
        node.setAttribute('min', '1');
        node.setAttribute('max', '5');
        node.setAttribute('value', '9');
        div0.appendChild(node);
      }
      const htmlInput = document.createElement('input');
      htmlInput.setAttribute('type', 'range');
      div0.appendChild(htmlInput);
      const domSelector = new DOMSelector(window);
      assert.strictEqual(domSelector.matches(':in-range', svgInput), false);
      assert.strictEqual(domSelector.matches(':out-of-range', svgInput), false);
      assert.strictEqual(
        domSelector.matches(':out-of-range', nullInput),
        false
      );
      assert.strictEqual(domSelector.closest(':in-range', nullInput), null);
      assert.deepEqual(domSelector.querySelectorAll(':in-range', div0), [
        htmlInput
      ]);
      assert.deepEqual(domSelector.querySelectorAll(':out-of-range', div0), []);
    });

    it('should not match form pseudo-classes on non-HTML form elements', () => {
      const div0 = document.getElementById('div0');
      const svgForm = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'form'
      );
      const svgInput = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'input'
      );
      const nullTextarea = document.createElementNS(null, 'textarea');
      const nullButton = document.createElementNS(null, 'button');
      svgInput.setAttribute('required', '');
      nullButton.setAttribute('disabled', '');
      svgForm.appendChild(svgInput);
      div0.appendChild(svgForm);
      div0.appendChild(nullTextarea);
      div0.appendChild(nullButton);
      const htmlForm = document.createElement('form');
      const htmlInput = document.createElement('input');
      htmlInput.setAttribute('required', '');
      htmlForm.appendChild(htmlInput);
      htmlForm.appendChild(
        document.createElementNS('http://www.w3.org/2000/svg', 'input')
      );
      div0.appendChild(htmlForm);
      const domSelector = new DOMSelector(window);
      assert.strictEqual(domSelector.matches(':valid', svgInput), false);
      assert.strictEqual(domSelector.matches(':invalid', svgInput), false);
      assert.strictEqual(domSelector.matches(':valid', svgForm), false);
      assert.strictEqual(domSelector.matches(':read-only', svgInput), true);
      assert.strictEqual(
        domSelector.matches(':read-write', nullTextarea),
        false
      );
      assert.strictEqual(domSelector.matches(':enabled', nullTextarea), false);
      assert.strictEqual(domSelector.matches(':disabled', nullButton), false);
      assert.strictEqual(domSelector.closest(':invalid', svgInput), null);
      assert.deepEqual(domSelector.querySelectorAll(':invalid', div0), [
        htmlForm,
        htmlInput
      ]);
      assert.deepEqual(domSelector.querySelectorAll(':valid', div0), []);
      assert.deepEqual(domSelector.querySelectorAll(':enabled', div0), [
        htmlInput
      ]);
      assert.deepEqual(domSelector.querySelectorAll(':disabled', div0), []);
      assert.deepEqual(domSelector.querySelectorAll(':read-write', div0), [
        htmlInput
      ]);
    });

    it('should not use non-HTML optgroup or legend elements for :disabled', () => {
      const div0 = document.getElementById('div0');
      const select = document.createElement('select');
      const optgroup = document.createElementNS(null, 'optgroup');
      const option = document.createElement('option');
      optgroup.setAttribute('disabled', '');
      optgroup.appendChild(option);
      select.appendChild(optgroup);
      div0.appendChild(select);
      const fieldset = document.createElement('fieldset');
      const legend = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'legend'
      );
      const input = document.createElement('input');
      fieldset.setAttribute('disabled', '');
      legend.appendChild(input);
      fieldset.appendChild(legend);
      div0.appendChild(fieldset);
      const domSelector = new DOMSelector(window);
      assert.strictEqual(domSelector.matches(':disabled', option), false);
      assert.strictEqual(domSelector.matches(':enabled', option), true);
      assert.strictEqual(domSelector.matches(':disabled', input), true);
      assert.strictEqual(domSelector.matches(':read-write', input), false);
    });

    it('should check fieldset, datalist and select ancestors per HTML', () => {
      const div0 = document.getElementById('div0');
      const fieldset = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'fieldset'
      );
      const input = document.createElement('input');
      const text = document.createElement('input');
      fieldset.setAttribute('disabled', '');
      input.setAttribute('type', 'number');
      input.setAttribute('max', '5');
      input.setAttribute('value', '3');
      text.setAttribute('pattern', 'b');
      text.setAttribute('value', 'a');
      fieldset.appendChild(input);
      fieldset.appendChild(text);
      div0.appendChild(fieldset);
      const form = document.createElement('form');
      const datalist = document.createElementNS(null, 'datalist');
      const required = document.createElement('input');
      required.setAttribute('required', '');
      datalist.appendChild(required);
      form.appendChild(datalist);
      div0.appendChild(form);
      const select = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'select'
      );
      const button = document.createElement('button');
      select.appendChild(button);
      div0.appendChild(select);
      const domSelector = new DOMSelector(window);
      assert.strictEqual(domSelector.matches(':disabled', input), false);
      assert.strictEqual(domSelector.matches(':enabled', input), true);
      assert.strictEqual(domSelector.matches(':read-write', input), true);
      assert.strictEqual(domSelector.matches(':in-range', input), true);
      assert.strictEqual(domSelector.matches(':invalid', text), true);
      assert.strictEqual(domSelector.matches(':invalid', required), true);
      assert.strictEqual(domSelector.matches(':invalid', form), true);
      assert.strictEqual(domSelector.matches(':valid', button), true);
      assert.deepEqual(domSelector.querySelectorAll(':disabled', div0), []);
      const htmlDatalist = document.createElement('datalist');
      const range = document.createElement('input');
      range.setAttribute('type', 'number');
      range.setAttribute('max', '5');
      range.setAttribute('value', '9');
      htmlDatalist.appendChild(range);
      div0.appendChild(htmlDatalist);
      assert.strictEqual(domSelector.matches(':out-of-range', range), false);
      assert.deepEqual(domSelector.querySelectorAll(':in-range', div0), [
        input
      ]);
      assert.deepEqual(
        domSelector.querySelectorAll('fieldset > :read-write', div0),
        [input, text]
      );
    });

    it('should match :link and :any-link on HTML and SVG links only', () => {
      const div0 = document.getElementById('div0');
      const htmlA = document.createElement('a');
      const svgA = document.createElementNS('http://www.w3.org/2000/svg', 'a');
      const svgArea = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'area'
      );
      const nullA = document.createElementNS(null, 'a');
      const p = document.createElement('p');
      for (const node of [htmlA, svgA, svgArea, nullA]) {
        node.setAttribute('href', '#foo');
        div0.appendChild(node);
      }
      nullA.appendChild(p);
      const domSelector = new DOMSelector(window);
      assert.strictEqual(domSelector.matches(':any-link', svgA), true);
      assert.strictEqual(domSelector.matches(':link', svgArea), false);
      assert.strictEqual(domSelector.matches(':any-link', nullA), false);
      assert.strictEqual(domSelector.matches(':link > p', p), false);
      assert.strictEqual(domSelector.matches(':not(:any-link) > p', p), true);
      assert.strictEqual(domSelector.closest(':any-link', p), null);
      assert.strictEqual(domSelector.matches(':has(:link)', div0), true);
      assert.deepEqual(domSelector.querySelectorAll(':any-link', div0), [
        htmlA,
        svgA
      ]);
      assert.deepEqual(
        domSelector.querySelectorAll('*|a:is(:link)[*|href]', div0),
        [htmlA, svgA]
      );
    });

    it('should match form pseudo-classes by the input type state', () => {
      const div0 = document.getElementById('div0');
      div0.innerHTML = `<form>
          <input type="CHECKBOX" id="check" checked>
          <input type="Radio" id="radio">
          <input type="TEXT" id="text" placeholder="foo" required>
          <input type="foo" id="foo" placeholder="foo" required>
          <input type="NUMBER" id="number" min="1" value="0">
          <button type="RESET" id="reset"></button>
          <input type="Submit" id="submit">
        </form>`;
      const check = document.getElementById('check');
      const radio = document.getElementById('radio');
      const text = document.getElementById('text');
      const foo = document.getElementById('foo');
      const number = document.getElementById('number');
      const submit = document.getElementById('submit');
      radio.checked = true;
      const domSelector = new DOMSelector(window);
      assert.deepEqual(domSelector.querySelectorAll(':checked', div0), [
        check,
        radio
      ]);
      assert.deepEqual(domSelector.querySelectorAll(':default', div0), [
        check,
        submit
      ]);
      assert.deepEqual(domSelector.querySelectorAll(':required', div0), [
        text,
        foo
      ]);
      assert.deepEqual(
        domSelector.querySelectorAll(':placeholder-shown', div0),
        [text, foo]
      );
      assert.deepEqual(domSelector.querySelectorAll(':out-of-range', div0), [
        number
      ]);
    });

    it('should match :placeholder-shown on textarea with multi-line placeholder', () => {
      const div0 = document.getElementById('div0');
      const textarea = document.createElement('textarea');
      textarea.setAttribute('placeholder', 'line 1\nline 2');
      div0.appendChild(textarea);
      const domSelector = new DOMSelector(window);
      assert.strictEqual(
        domSelector.matches(':placeholder-shown', textarea),
        true
      );
      assert.deepEqual(
        domSelector.querySelectorAll(':placeholder-shown', div0),
        [textarea]
      );
    });

    it('should match :target by the encoded URL fragment', () => {
      for (const [fragment, id] of [
        ['日本語', '日本語'],
        ['Caf%C3%A9', 'Café'],
        ['foo bar', 'foo bar'],
        ['100%', '100%'],
        ['a%20b', 'a%20b'],
        ['%FF', '\uFFFD'],
        ['foo', 'foo']
      ]) {
        const { window: win } = new JSDOM('<div></div><div></div>', {
          url: `https://example.com/#${fragment}`
        });
        const [target, other] = win.document.querySelectorAll('div');
        target.id = id;
        other.id = 'a b';
        const domSelector = new DOMSelector(win);
        assert.deepEqual(
          domSelector.querySelectorAll(':target', win.document),
          [target],
          `querySelectorAll ${fragment}`
        );
        assert.strictEqual(domSelector.matches(':target', target), true);
        assert.strictEqual(domSelector.matches(':target', other), false);
        win.close();
      }
    });

    it('should match :target for the first indicated element only', () => {
      const { window: win } = new JSDOM(
        `<svg><a name="foo"></a></svg>
        <p name="foo"></p>
        <a name="foo" id="name1"></a>
        <a name="foo" id="name2"></a>
        <a name="bar"></a>
        <p id="bar" class="id1"></p>
        <p id="bar" class="id2"></p>`,
        { url: 'https://example.com/#foo' }
      );
      const { document: doc } = win;
      const domSelector = new DOMSelector(win);
      const getTargets = () => {
        domSelector.clear();
        const nodes = [...doc.querySelectorAll('*')].filter(node =>
          domSelector.matches(':target', node)
        );
        assert.deepEqual(domSelector.querySelectorAll(':target', doc), nodes);
        return nodes;
      };
      assert.deepEqual(getTargets(), [doc.getElementById('name1')]);
      win.location.hash = '#bar';
      assert.deepEqual(getTargets(), [doc.querySelector('.id1')]);
      win.location.hash = '#baz';
      assert.deepEqual(getTargets(), []);
      win.close();
    });

    it('should not match form pseudo-classes on other non-HTML elements', () => {
      const div0 = document.getElementById('div0');
      const svgDetails = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'details'
      );
      const nullInput = document.createElementNS(null, 'input');
      const svgSelect = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'select'
      );
      const nullProgress = document.createElementNS(null, 'progress');
      const span = document.createElement('span');
      const form = document.createElement('form');
      const svgButton = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'button'
      );
      const button = document.createElement('button');
      svgDetails.setAttribute('open', '');
      svgSelect.setAttribute('required', '');
      form.appendChild(svgButton);
      form.appendChild(button);
      div0.appendChild(svgDetails);
      div0.appendChild(nullInput);
      div0.appendChild(svgSelect);
      div0.appendChild(nullProgress);
      div0.appendChild(span);
      div0.appendChild(form);
      const domSelector = new DOMSelector(window);
      assert.strictEqual(domSelector.matches(':open', svgDetails), false);
      assert.strictEqual(domSelector.matches(':optional', nullInput), false);
      assert.strictEqual(domSelector.matches(':required', svgSelect), false);
      assert.strictEqual(
        domSelector.matches(':indeterminate', nullProgress),
        false
      );
      assert.strictEqual(
        domSelector.matches(':indeterminate + span', span),
        false
      );
      assert.strictEqual(domSelector.matches(':default', svgButton), false);
      assert.strictEqual(domSelector.matches(':default', button), true);
      assert.strictEqual(domSelector.closest(':default', button), button);
      assert.strictEqual(domSelector.matches(':has(:required)', div0), false);
      assert.deepEqual(
        domSelector.querySelectorAll(
          ':is(:open, :optional, :required, :indeterminate, :default)',
          div0
        ),
        [button]
      );
      assert.deepEqual(
        domSelector.querySelectorAll('*|*:not(:optional)', div0),
        [
          svgDetails,
          nullInput,
          svgSelect,
          nullProgress,
          span,
          form,
          svgButton,
          button
        ]
      );
    });

    it('should match pseudo-classes on HTML and SVG elements in XML document', () => {
      const doc = new window.DOMParser().parseFromString(
        `<root xmlns="urn:x" xmlns:h="http://www.w3.org/1999/xhtml"
          xmlns:svg="http://www.w3.org/2000/svg">
          <h:a href="#foo"/>
          <svg:a href="#foo"/>
          <a href="#foo"/>
          <h:details open=""/>
          <details open=""/>
          <h:input required=""/>
          <input required=""/>
          <h:progress/>
          <progress/>
        </root>`,
        'application/xml'
      );
      const [htmlA, htmlDetails, htmlInput, htmlProgress] = [
        'a',
        'details',
        'input',
        'progress'
      ].map(name =>
        doc.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', name).item(0)
      );
      const [svgA] = doc.getElementsByTagNameNS(
        'http://www.w3.org/2000/svg',
        'a'
      );
      const domSelector = new DOMSelector(window);
      assert.deepEqual(domSelector.querySelectorAll(':any-link', doc), [
        htmlA,
        svgA
      ]);
      assert.deepEqual(domSelector.querySelectorAll(':link[*|href]', doc), [
        htmlA,
        svgA
      ]);
      assert.deepEqual(domSelector.querySelectorAll(':open', doc), [
        htmlDetails
      ]);
      assert.deepEqual(domSelector.querySelectorAll(':required', doc), [
        htmlInput
      ]);
      assert.deepEqual(domSelector.querySelectorAll(':indeterminate', doc), [
        htmlProgress
      ]);
    });

    it('should match :indeterminate on radio button groups', () => {
      const div0 = document.getElementById('div0');
      div0.innerHTML = `<input type="radio" id="radio0">
        <input type="radio" checked>
        <input type="radio" name="group" id="radio1">
        <form><input type="radio" name="group" checked>
          <input type="radio" name="group" id="radio3"></form>
        <input type="radio" name="other" id="radio2">
        <input type="RADIO" name="other" checked>`;
      const radio0 = document.getElementById('radio0');
      const radio1 = document.getElementById('radio1');
      const radio2 = document.getElementById('radio2');
      const radio3 = document.getElementById('radio3');
      const spyMatch = sinon.spy(Nwsapi.prototype, 'match');
      const spyClosest = sinon.spy(Nwsapi.prototype, 'closest');
      const domSelector = new DOMSelector(window);
      const matched = [radio0, radio1, radio2, radio3].map(radio =>
        domSelector.matches(':indeterminate', radio)
      );
      const closest = [radio0, radio1, radio2, radio3].map(radio =>
        domSelector.closest('input:indeterminate', radio)
      );
      const checked = domSelector.check(':indeterminate', radio0);
      const nwsapiCalled = spyMatch.called || spyClosest.called;
      spyMatch.restore();
      spyClosest.restore();
      assert.strictEqual(div0.isConnected, true, 'connected');
      assert.deepEqual(matched, [true, true, false, false], 'matches');
      assert.deepEqual(closest, [radio0, radio1, null, null], 'closest');
      assert.strictEqual(checked.match, true, 'check');
      assert.strictEqual(nwsapiCalled, false, 'handled by the finder');
      assert.deepEqual(domSelector.querySelectorAll(':indeterminate', div0), [
        radio0,
        radio1
      ]);
    });

    it('should match pseudo-class names case-insensitively', () => {
      const ul1 = document.getElementById('ul1');
      const li1 = document.getElementById('li1');
      const li2 = document.getElementById('li2');
      const li3 = document.getElementById('li3');
      const domSelector = new DOMSelector(window);
      assert.deepEqual(domSelector.querySelectorAll('li:FIRST-CHILD', ul1), [
        li1
      ]);
      assert.deepEqual(domSelector.querySelectorAll('li:Not(#li1)', ul1), [
        li2,
        li3
      ]);
      assert.deepEqual(domSelector.querySelectorAll('li:NOT(.LI)', ul1), [
        li1,
        li2,
        li3
      ]);
      assert.deepEqual(
        domSelector.querySelectorAll('div:HAS(> ul)', document),
        [document.getElementById('div2')]
      );
      assert.deepEqual(domSelector.querySelectorAll('li::BEFORE', ul1), []);
    });

    it('should query elements matching :nth-child() with complex of S', () => {
      const domSelector = new DOMSelector(window);
      assert.deepEqual(
        domSelector.querySelectorAll(':nth-child(1 of .foo > p)', document),
        [document.getElementById('p1'), document.getElementById('p4')]
      );
      assert.deepEqual(
        domSelector.querySelectorAll(':nth-last-child(1 of p + p)', document),
        [
          document.getElementById('p3'),
          document.getElementById('p6'),
          document.getElementById('p9')
        ]
      );
      assert.deepEqual(
        domSelector.querySelectorAll('dd:nth-child(odd of dt ~ dd)', document),
        [document.getElementById('dd1'), document.getElementById('dd3')]
      );
    });

    it('should query :default buttons by their form owner', () => {
      const div0 = document.getElementById('div0');
      div0.innerHTML = `<button id="outside" form="form2"></button>
        <form id="form2">
          <button id="other" form="form3"></button>
          <button id="inside"></button>
        </form>
        <form id="form3"></form>`;
      const domSelector = new DOMSelector(window);
      assert.deepEqual(domSelector.querySelectorAll(':default', div0), [
        document.getElementById('outside'),
        document.getElementById('other')
      ]);
    });

    it('should throw DOMException for invalid selector', () => {
      const domSelector = new DOMSelector(window);
      assert.throws(
        () => domSelector.querySelectorAll(1, document.documentElement),
        e => {
          assert.strictEqual(e instanceof window.DOMException, true, 'error');
          assert.strictEqual(e.name, 'SyntaxError', 'name');
          assert.strictEqual(e.message, 'Invalid selector 1', 'message');
          return true;
        }
      );
    });

    it('should throw RangeError for too long selector', () => {
      const domSelector = new DOMSelector(window, null, {
        maxLength: 10
      });
      assert.throws(
        () =>
          domSelector.querySelectorAll(
            `.${'a'.repeat(10)}`,
            document.documentElement
          ),
        e => {
          assert.strictEqual(e instanceof window.RangeError, true, 'error');
          assert.strictEqual(
            e.message,
            'Selector exceeds maximum allowed length of 10.',
            'message'
          );
          return true;
        }
      );
    });

    it('should return empty array for too long selector', () => {
      const domSelector = new DOMSelector(window, null, {
        maxLength: 10
      });
      const res = domSelector.querySelectorAll(
        `.${'a'.repeat(10)}`,
        document.documentElement,
        {
          noexcept: true
        }
      );
      assert.deepEqual(res, [], 'result');
    });

    it('should match complex logical selectors across query contexts', () => {
      document.body.innerHTML = `
        <div id="container" class="container">
          <div id="scope">
            <div id="target" class="box">
              <div class="parent"><div class="child"></div></div>
            </div>
          </div>
        </div>`;
      const container = document.getElementById('container');
      const scope = document.getElementById('scope');
      const target = document.getElementById('target');
      const domSelector = new DOMSelector(window);
      const cases = [
        [document, ':is(.container .box)', [target]],
        [scope, ':is(.container .box)', [target]],
        [
          document,
          ':has(.parent .child)',
          [document.documentElement, document.body, container, scope, target]
        ],
        [scope, ':has(.parent .child)', [target]]
      ];
      for (const [context, selector, expected] of cases) {
        const res = domSelector.querySelectorAll(selector, context);
        assert.deepEqual(res, expected, selector);
      }
    });

    it('should throw DOMException for invalid equality selectors', () => {
      const node = document.createElement('div');
      node.setAttribute('data-testid', 'target');
      document.body.appendChild(node);
      const selectors = [
        '[data-testid="target" z]',
        '[data-testid="target"] garbage|node',
        '[data-testid="target"]:not(',
        '[data-testid="target"],'
      ];
      const domSelector = new DOMSelector(window);
      for (const selector of selectors) {
        assert.throws(
          () => domSelector.querySelectorAll(selector, document),
          e => {
            assert.strictEqual(
              e instanceof window.DOMException,
              true,
              'instance'
            );
            assert.strictEqual(e.name, SYNTAX_ERR, 'name');
            return true;
          }
        );
      }
    });

    it('should keep attribute case rules separate for HTML and SVG', () => {
      const root = document.createElement('div');
      root.innerHTML =
        '<input type="TEXT" data-probe><svg type="TEXT" data-probe></svg>';
      document.body.appendChild(root);
      const [input, svg] = root.children;
      const domSelector = new DOMSelector(window);
      for (const selector of ['[type="text"]', '[type="text"][data-probe]']) {
        root.append(input, svg);
        domSelector.clear(true);
        const before = domSelector.querySelectorAll(selector, root);
        assert.deepEqual(before, [input], 'HTML first');
        assert.strictEqual(domSelector.querySelector(selector, root), input);
        root.prepend(svg);
        domSelector.clear(true);
        const after = domSelector.querySelectorAll(selector, root);
        assert.deepEqual(after, [input], 'SVG first');
        assert.strictEqual(domSelector.querySelector(selector, root), input);
      }
    });

    it('should keep pending attribute queries within their context', () => {
      const root = document.createElement('div');
      root.innerHTML =
        '<div data-container><span data-testid="target"></span></div>';
      const container = root.firstElementChild;
      const target = container.firstElementChild;
      const before = target.cloneNode();
      const after = target.cloneNode();
      document.body.append(before, root, after);
      const domSelector = new DOMSelector(window);
      const cases = [
        ['[data-testid="target"]', [target]],
        ['[data-testid="target"], span', [target]],
        [':scope, [data-testid="target"]', [target]],
        ['[data-container] [data-testid="target"]', [target]],
        ['body [data-testid="target"]', [target]]
      ];
      for (const [selector, expected] of cases) {
        const res = domSelector.querySelectorAll(selector, container);
        assert.deepEqual(res, expected, selector);
      }
      container.remove();
      const detached = domSelector.querySelectorAll(
        '[data-testid="target"]',
        container
      );
      assert.deepEqual(detached, [target], 'detached context');
    });

    it('should keep pending attribute queries within a shadow root', () => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const shadow = host.attachShadow({ mode: 'open' });
      shadow.innerHTML =
        '<span data-testid="target"></span><div><span data-testid="target"></span></div>';
      const container = shadow.lastElementChild;
      const target = container.firstElementChild;
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll(
        '[data-testid="target"], span',
        container
      );
      assert.deepEqual(res, [target], 'result');
    });

    it('should throw TypeError when querySelectorAll args missing', () => {
      assert.throws(
        () => new DOMSelector(window).querySelectorAll(),
        window.TypeError,
        'Unexpected type Undefined'
      );
    });

    it('should throw DOMException for invalid querySelectorAll', () => {
      assert.throws(
        () =>
          new DOMSelector(window).querySelectorAll('[foo=bar baz]', document),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(
            e.message,
            'Invalid selector [foo=bar baz]',
            'message'
          );
          return true;
        }
      );
    });

    it('should output console warning for unsupported queryAll', () => {
      const stubWarn = sinon.stub(console, 'warn');
      const node = document.getElementById('div1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('dt:blank', node, {
        warn: true
      });
      const { called } = stubWarn;
      stubWarn.restore();
      assert.strictEqual(called, true, 'warn');
      assert.deepEqual(res, [], 'result');
    });

    it('should query all matching elements under container node', () => {
      const node = document.getElementById('div1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('dt', node);
      assert.deepEqual(
        res,
        [
          document.getElementById('dt1'),
          document.getElementById('dt2'),
          document.getElementById('dt3')
        ],
        'result'
      );

      const res2 = domSelector.querySelectorAll('dt', node);
      assert.deepEqual(
        res2,
        [
          document.getElementById('dt1'),
          document.getElementById('dt2'),
          document.getElementById('dt3')
        ],
        'result'
      );
    });

    it('should query all matching elements under document root', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('dt', document);
      assert.deepEqual(
        res,
        [
          document.getElementById('dt1'),
          document.getElementById('dt2'),
          document.getElementById('dt3')
        ],
        'result'
      );
    });

    it('should return empty array when no elements match', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('ol', document);
      assert.deepEqual(res, [], 'result');
    });

    it('should query all elements matching universal selector *', () => {
      const walker = document.createTreeWalker(document, 1);
      let nodeCount = 0;
      let refNode = walker.nextNode();
      while (refNode) {
        nodeCount++;
        refNode = walker.nextNode();
      }
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('*', document);
      assert.deepEqual(res.length, nodeCount, 'result');
    });

    it('should query all descendant elements under reference node', () => {
      const refPoint = document.getElementById('dl1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('*', refPoint);
      assert.deepEqual(
        res,
        [
          document.getElementById('dt1'),
          document.getElementById('dd1'),
          document.getElementById('span1'),
          document.getElementById('dt2'),
          document.getElementById('dd2'),
          document.getElementById('span2'),
          document.getElementById('dt3'),
          document.getElementById('dd3'),
          document.getElementById('span3')
        ],
        'result'
      );
    });

    it('should query descendants matching ancestor body chain', () => {
      const refPoint = document.getElementById('dl1');
      const target = document.getElementById('dt1');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('body #dt1', refPoint);
      assert.deepEqual(res, [target], 'result');
    });

    it('should query all elements matching class selector .li', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('.li', document);
      assert.deepEqual(
        res,
        [
          document.getElementById('li1'),
          document.getElementById('li2'),
          document.getElementById('li3')
        ],
        'result'
      );
    });

    it('should return empty array when complex sibling fails', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('ul.li + .li', document);
      assert.deepEqual(res, [], 'result');
    });

    it('should return empty array for pseudo-element ::slotted', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('::slotted(foo)', document);
      assert.deepEqual(res, [], 'result');
    });

    it('should return empty array for unclosed ::slotted(foo', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('::slotted(foo', document);
      assert.deepEqual(res, [], 'result');
    });

    it('should query elements matching :nth-child(n of .div)', () => {
      const root = document.createElement('div');
      const node = document.createElement('div');
      root.id = 'root';
      root.classList.add('div');
      node.id = 'div';
      node.classList.add('div');
      root.append(node);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll(':nth-child(n of .div)', root);
      assert.deepEqual(res, [node], 'result');
    });

    it('should ignore text and comment nodes for nth-child matching', () => {
      const root = document.createElement('div');
      const foo1 = document.createElement('div');
      const foo2 = document.createElement('div');
      const foo3 = document.createElement('div');
      foo1.className = 'foo';
      foo2.className = 'foo';
      foo3.className = 'foo';
      root.append(
        document.createTextNode('before'),
        foo1,
        document.createComment('gap'),
        foo2,
        document.createTextNode('middle'),
        foo3,
        document.createComment('after')
      );
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('.foo:nth-child(odd)', root);
      assert.deepEqual(res, [foo1, foo3], 'result');
    });

    it('should ignore text and comment nodes for nth-of-type matching', () => {
      const root = document.createElement('div');
      const span1 = document.createElement('span');
      const div = document.createElement('div');
      const span2 = document.createElement('span');
      const span3 = document.createElement('span');
      span1.id = 'span1';
      span2.id = 'span2';
      span3.id = 'span3';
      root.append(
        document.createTextNode('before'),
        span1,
        document.createComment('gap'),
        div,
        document.createTextNode('middle'),
        span2,
        document.createComment('after'),
        span3
      );
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('span:nth-of-type(odd)', root);
      assert.deepEqual(res, [span1, span3], 'result');
    });

    it('should query all shadow children matching :host div', () => {
      const node = document.createElement('div');
      const parent = document.getElementById('div0');
      parent.appendChild(node);
      const root = node.attachShadow({ mode: 'open' });
      root.innerHTML = '<div></div><div></div>';
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll(':host div', root);
      assert.deepEqual(
        res,
        [root.firstElementChild, root.lastElementChild],
        'result'
      );
    });

    it('should not return the shadow root of the host', () => {
      const host = document.createElement('div');
      document.getElementById('div0').appendChild(host);
      host.innerHTML = '<span></span>';
      host.attachShadow({ mode: 'open' }).innerHTML = '<span></span>';
      const domSelector = new DOMSelector(window);
      assert.deepEqual(domSelector.querySelectorAll(':host:host', host), []);
      assert.deepEqual(
        domSelector.querySelectorAll(':host:has(span)', host),
        []
      );
    });

    it('should query elements matching complex nested :is()', () => {
      const domSelector = new DOMSelector(window);
      const parent = document.getElementById('div1');
      const node = document.getElementById('ul1');
      const res = domSelector.querySelectorAll(
        ':is(ol:is(:only-child, :last-child), ul:is(:only-child, :last-child))',
        parent
      );
      assert.deepEqual(res, [node], 'result');
    });

    it('should wrap querySelectorAll result array with idlUtils', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      const parent = node.parentNode;
      parent._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.querySelectorAll('#li2', parent);
      delete parent._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(res, [node], 'result');
    });

    it('should query element matching compound class and ID', () => {
      const node = document.getElementById('li2');
      document._ownerDocument = document;
      const domSelector = new DOMSelector(window, document);
      const res = domSelector.querySelectorAll('.li#li2', document);
      assert.deepEqual(res, [node], 'result');
    });

    it('should wrap querySelectorAll results for compound selector', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      document._ownerDocument = document;
      const domSelector = new DOMSelector(window, document, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.querySelectorAll('.li#li2', document);
      delete document._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 2, 'called');
      assert.deepEqual(res, [node], 'result');
    });

    it('should return empty array for pseudo-element in queryAll', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('li2');
      const parent = node.parentNode;
      parent._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const res = domSelector.querySelectorAll('#li2::before', parent);
      delete parent._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(res, [], 'result');
    });

    it('should query elements matching :is() with of-type', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('dl1');
      const parent = node.parentNode;
      parent._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const selector = 'dt:is(:first-of-type, :last-of-type)';
      const res = domSelector.querySelectorAll(selector, parent);
      delete parent._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(
        res,
        [document.getElementById('dt1'), document.getElementById('dt3')],
        'result'
      );
    });

    it('should return empty array for pseudo-element on :is()', () => {
      const wrapperForImpl = sinon.stub().callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const node = document.getElementById('dl1');
      const parent = node.parentNode;
      parent._ownerDocument = document;
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const selector = 'dt:is(:first-of-type, :last-of-type)::before';
      const res = domSelector.querySelectorAll(selector, parent);
      delete parent._ownerDocument;
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(res, [], 'result');
    });

    it('should query matching elements from document using :is()', () => {
      const wrapperForImpl = sinon.stub();
      wrapperForImpl.callsFake(node => node);
      const i = wrapperForImpl.callCount;
      const idlUtils = {
        wrapperForImpl
      };
      const domSelector = new DOMSelector(window, null, {
        domSymbolTree: {},
        idlUtils
      });
      const selector = 'dt:is(:first-of-type, :last-of-type)';
      const res = domSelector.querySelectorAll(selector, document);
      assert.strictEqual(wrapperForImpl.callCount, i + 1, 'called');
      assert.deepEqual(
        res,
        [document.getElementById('dt1'), document.getElementById('dt3')],
        'result'
      );
    });

    it('should query elements using word attribute matcher ~=', () => {
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('*[class~="dd"]', document);
      assert.deepEqual(
        res,
        [
          document.getElementById('dd1'),
          document.getElementById('dd2'),
          document.getElementById('dd3')
        ],
        'result'
      );
    });

    it('should match equal attribute values in different namespaces', () => {
      const node = document.createElement('div');
      node.setAttribute('data-testid', 'other');
      node.setAttributeNS('urn:test', 'data-testid', 'target');
      document.body.appendChild(node);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll(
        '[data-testid="target"]',
        document
      );
      assert.deepEqual(res, [node], 'result');
    });

    it('should match a prefixed attribute when the ordinary value differs', () => {
      const node = document.createElement('div');
      node.setAttribute('data-testid', 'other');
      node.setAttributeNS('urn:test', 'p:data-testid', 'target');
      document.body.appendChild(node);
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll(
        '[data-testid="target"]',
        document
      );
      assert.deepEqual(res, [node], 'result');
    });

    it('should distinguish empty and missing attribute values', () => {
      const node = document.createElement('div');
      document.body.appendChild(node);
      const domSelector = new DOMSelector(window);
      const before = domSelector.querySelectorAll('[data-testid=""]', document);
      assert.deepEqual(before, [], 'missing attribute');
      node.setAttribute('data-testid', '');
      const after = domSelector.querySelectorAll('[data-testid=""]', document);
      assert.deepEqual(after, [node], 'empty attribute');
    });

    it('should query equal attribute values after mutations', () => {
      const node = document.createElement('div');
      node.setAttribute('data-testid', 'target');
      document.body.appendChild(node);
      const domSelector = new DOMSelector(window);
      const before = domSelector.querySelectorAll(
        '[data-testid="target"]',
        document
      );
      assert.deepEqual(before, [node], 'before mutation');
      node.setAttribute('data-testid', 'other');
      domSelector.clear();
      const after = domSelector.querySelectorAll(
        '[data-testid="target"]',
        document
      );
      assert.deepEqual(after, [], 'after mutation');
      const replacement = node.cloneNode();
      replacement.setAttribute('data-testid', 'target');
      node.replaceWith(replacement);
      domSelector.clear();
      const res = domSelector.querySelectorAll(
        '[data-testid="target"]',
        document
      );
      assert.deepEqual(res, [replacement], 'after replacement');
    });

    it('should preserve attribute value case rules for equality selectors', () => {
      const node = document.createElement('div');
      node.setAttribute('data-testid', 'TARGET');
      const input = document.createElement('input');
      input.setAttribute('type', 'TEXT');
      document.body.append(node, input);
      const cases = [
        ['[data-testid="target"]', []],
        ['[data-testid="target" i]', [node]],
        ['[data-testid="target" s]', []],
        ['[type="text"]', [input]]
      ];
      const domSelector = new DOMSelector(window);
      for (const [selector, expected] of cases) {
        const res = domSelector.querySelectorAll(selector, document);
        assert.deepEqual(res, expected, selector);
      }
    });

    it('should query quoted attribute values containing special characters', () => {
      const node = document.createElement('div');
      document.body.appendChild(node);
      const cases = [
        ['a b', 'a b'],
        ['«label»', '«label»'],
        ['a\u0000b', 'a\uFFFDb']
      ];
      const domSelector = new DOMSelector(window);
      for (const [value, expected] of cases) {
        node.setAttribute('data-testid', expected);
        const res = domSelector.querySelectorAll(
          `[data-testid="${value}"]`,
          document
        );
        assert.deepEqual(res, [node], value);
      }
    });

    it('should query escaped attribute names and values', () => {
      const node = document.createElement('div');
      node.setAttribute('data-testid', 'target');
      document.body.appendChild(node);
      const selectors = [
        '[data-\\74 estid="target"]',
        '[data-testid="\\74 arget"]'
      ];
      const domSelector = new DOMSelector(window);
      for (const selector of selectors) {
        const res = domSelector.querySelectorAll(selector, document);
        assert.deepEqual(res, [node], selector);
      }
    });

    it('should query simple attribute selectors in tree order', () => {
      const root = document.createElement('div');
      root.setAttribute('hidden', '');
      root.innerHTML = '<div hidden><span hidden></span></div>';
      const child1 = root.firstElementChild;
      const child2 = child1.firstElementChild;
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('[hidden]', root);
      assert.deepEqual(res, [child1, child2], 'result');
    });

    it('should keep attribute queries within each context in tree order', () => {
      const connected = document.createElement('section');
      document.body.appendChild(connected);
      const detached = document.createElement('section');
      connected.setAttribute('data-match', 'yes');
      detached.setAttribute('data-match', 'yes');
      const fragment = document.createDocumentFragment();
      const host = document.createElement('div');
      document.body.appendChild(host);
      const shadow = host.attachShadow({ mode: 'open' });
      const outside = document.createElement('div');
      outside.setAttribute('data-match', 'yes');
      document.body.appendChild(outside);
      const domSelector = new DOMSelector(window);
      const selector = '[data-match="yes"]';
      for (const context of [connected, detached, fragment, shadow]) {
        const container = document.createElement('div');
        container.innerHTML =
          'text<!-- comment --><div><p data-match="yes"></p>' +
          '<div><span data-match="yes"></span></div></div>' +
          '<p data-match="yes"></p><div><i></i></div>';
        const first = container.firstElementChild.firstElementChild;
        const nested = first.nextElementSibling.firstElementChild;
        const last = container.firstElementChild.nextElementSibling;
        const shadowHost = document.createElement('div');
        shadowHost.attachShadow({ mode: 'open' }).innerHTML =
          '<p data-match="yes"></p>';
        container.prepend(shadowHost);
        context.appendChild(container);

        assert.strictEqual(domSelector.querySelector(selector, context), first);
        assert.deepEqual(domSelector.querySelectorAll(selector, context), [
          first,
          nested,
          last
        ]);
        first.remove();
        nested.setAttribute('data-match', 'no');
        assert.strictEqual(domSelector.querySelector(selector, context), last);
        assert.deepEqual(domSelector.querySelectorAll(selector, context), [
          last
        ]);
        last.remove();
        assert.strictEqual(domSelector.querySelector(selector, context), null);
        assert.deepEqual(domSelector.querySelectorAll(selector, context), []);
      }
    });

    it('should leave unsupported attribute selectors to Finder', () => {
      const root = document.createElement('div');
      root.innerHTML =
        '<span class="target" data-testid="target"></span>' +
        '<span class="other"></span>';
      const [target, other] = root.children;
      target.setAttributeNS(
        'http://www.w3.org/XML/1998/namespace',
        'xml:lang',
        'en'
      );
      const cases = [
        ['[DATA-TESTID]', [target]],
        ['[data-testid="target"]', [target]],
        ['span[data-testid]', [target]],
        ['[data-testid], .other', [target, other]],
        ['[lang]', []]
      ];
      const domSelector = new DOMSelector(window);
      for (const [selector, expected] of cases) {
        const actual = domSelector.querySelectorAll(selector, root);
        assert.deepEqual(actual, expected, selector);
      }
    });

    it('should keep rejecting unsupported query contexts', () => {
      const domSelector = new DOMSelector(window);
      assert.throws(
        () =>
          domSelector.querySelectorAll(
            '[data-testid]',
            document.createTextNode('text')
          ),
        window.TypeError,
        'Unexpected node #text'
      );
    });

    it('should query document and shadow root contexts', () => {
      document.documentElement.setAttribute('data-testid', 'html');
      const child = document.createElement('span');
      child.setAttribute('data-testid', 'child');
      document.body.append(child);
      const host = document.createElement('div');
      const shadow = host.attachShadow({ mode: 'open' });
      shadow.innerHTML = '<span data-testid="shadow"></span>';
      const shadowChild = shadow.firstElementChild;
      const domSelector = new DOMSelector(window);
      assert.deepEqual(
        domSelector.querySelectorAll('[data-testid]', document),
        [document.documentElement, child],
        'document'
      );
      assert.deepEqual(
        domSelector.querySelectorAll('[data-testid]', shadow),
        [shadowChild],
        'shadow root'
      );
    });

    it('should preserve local-name matching for namespaced attributes', () => {
      const root = document.createElement('div');
      root.innerHTML = '<span></span><svg></svg><svg></svg>';
      const [htmlElement, matchingSvg, caseSensitiveSvg] = root.children;
      htmlElement.setAttributeNS('urn:test', 'x:data-TestID', 'target');
      matchingSvg.setAttributeNS('urn:test', 'x:data-testid', 'target');
      caseSensitiveSvg.setAttributeNS('urn:test', 'x:data-TestID', 'target');
      const domSelector = new DOMSelector(window);
      const res = domSelector.querySelectorAll('[data-testid]', root);
      assert.deepEqual(res, [htmlElement, matchingSvg], 'result');
    });

    it('should leave simple attribute queries on XML documents to Finder', () => {
      const xmlDom = new JSDOM('<root><child data-testid="target"/></root>', {
        contentType: 'application/xml'
      });
      const xmlDocument = xmlDom.window.document;
      const domSelector = new DOMSelector(xmlDom.window);
      const res = domSelector.querySelectorAll(
        '[data-testid]',
        xmlDocument.documentElement
      );
      assert.deepEqual(res, [xmlDocument.documentElement.firstElementChild]);
      xmlDom.window.close();
    });

    it('should return a static data attribute query result after mutations', () => {
      const root = document.createElement('div');
      root.innerHTML = '<span data-testid="first"></span><span></span>';
      const [child1, child2] = root.children;
      const domSelector = new DOMSelector(window);
      const before = domSelector.querySelectorAll('[data-testid]', root);
      child1.removeAttribute('data-testid');
      child2.setAttribute('data-testid', 'second');
      const after = domSelector.querySelectorAll('[data-testid]', root);
      assert.notStrictEqual(after, before, 'fresh result');
      assert.deepEqual(before, [child1], 'before mutation');
      assert.deepEqual(after, [child2], 'after mutation');
    });

    it('should use the simple data attribute path with jsdom impl nodes', () => {
      const child = document.createElement('span');
      child.setAttribute('data-testid', 'target');
      document.body.append(child);
      const documentImpl = idlUtils.implForWrapper(document);
      const bodyImpl = idlUtils.implForWrapper(document.body);
      const domSelector = new DOMSelector(window, documentImpl, { idlUtils });
      const res = domSelector.querySelectorAll('[data-testid]', bodyImpl);
      assert.deepEqual(res, [child], 'result');
    });

    it('should not throw on elements in document without browsing context', () => {
      window.customElements.define(
        'x-defined',
        class extends window.HTMLElement {}
      );
      const doc = new window.DOMParser().parseFromString(
        `<x-defined id="custom"></x-defined><p id="p" is="x-defined"></p>
          <div id="div" tabindex="0"></div>`,
        'text/html'
      );
      const custom = doc.getElementById('custom');
      const p = doc.getElementById('p');
      const div = doc.getElementById('div');
      const domSelector = new DOMSelector(window);
      assert.strictEqual(doc.defaultView, null);
      assert.deepEqual(domSelector.querySelectorAll('body :defined', doc), [
        div
      ]);
      assert.strictEqual(domSelector.matches(':defined', custom), false);
      assert.strictEqual(domSelector.matches(':defined', p), false);
      assert.strictEqual(domSelector.closest(':defined', custom), doc.body);
      assert.deepEqual(domSelector.querySelectorAll(':enabled', doc), []);
      assert.deepEqual(domSelector.querySelectorAll(':disabled', doc), []);
      assert.strictEqual(domSelector.matches(':state(foo)', custom), false);
      assert.deepEqual(domSelector.querySelectorAll(':focus', doc), []);
      assert.deepEqual(domSelector.querySelectorAll(':focus-visible', doc), []);
      assert.deepEqual(domSelector.querySelectorAll(':focus-within', doc), []);
    });

    it('should match upgraded custom element moved into document without browsing context', () => {
      window.customElements.define(
        'x-moved',
        class extends window.HTMLElement {
          static formAssociated = true;
        }
      );
      const template = document.createElement('template');
      const doc = new window.DOMParser().parseFromString('', 'text/html');
      const domSelector = new DOMSelector(window);
      for (const parent of [doc.body, template.content]) {
        const node = document.createElement('x-moved');
        node.setAttribute('disabled', '');
        node.foo = true;
        parent.appendChild(node);
        assert.strictEqual(node.ownerDocument.defaultView, null);
        assert.strictEqual(domSelector.matches(':defined', node), true);
        assert.strictEqual(domSelector.matches(':disabled', node), true);
        assert.strictEqual(domSelector.matches(':enabled', node), false);
        assert.strictEqual(domSelector.matches(':state(foo)', node), true);
        assert.deepEqual(domSelector.querySelectorAll(':defined', parent), [
          node
        ]);
        assert.deepEqual(domSelector.querySelectorAll(':disabled', parent), [
          node
        ]);
      }
    });
  });
});

/**
 * monkey patch jsdom
 * @param {string} str - dom string
 * @returns {object} - patched JSDOM instance
 */
const jsdom = (str = '') => {
  const dom = new JSDOM(str, {
    runScripts: 'dangerously',
    url: 'http://localhost/',
    beforeParse: window => {
      const domSelector = new DOMSelector(window);
      window.Element.prototype.matches = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return domSelector.matches(selector, this);
      };
      window.Element.prototype.closest = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return domSelector.closest(selector, this);
      };
      window.Document.prototype.querySelector = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return domSelector.querySelector(selector, this);
      };
      window.DocumentFragment.prototype.querySelector = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return domSelector.querySelector(selector, this);
      };
      window.Element.prototype.querySelector = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return domSelector.querySelector(selector, this);
      };
      window.Document.prototype.querySelectorAll = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return domSelector.querySelectorAll(selector, this);
      };
      window.DocumentFragment.prototype.querySelectorAll = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return domSelector.querySelectorAll(selector, this);
      };
      window.Element.prototype.querySelectorAll = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return domSelector.querySelectorAll(selector, this);
      };
    }
  });
  return dom;
};

describe('patched JSDOM', () => {
  const globalKeys = ['DOMParser'];
  const domStr =
    '<!doctype html><html lang="en"><head></head><body></body></html>';
  let window, document;
  beforeEach(() => {
    const dom = jsdom(domStr);
    window = dom.window;
    document = dom.window.document;
    for (const key of globalKeys) {
      global[key] = dom.window[key];
    }
  });
  afterEach(() => {
    document = null;
    window.close();
    window = null;
    for (const key of globalKeys) {
      delete global[key];
    }
  });

  describe('Element.matches()', () => {
    it('should throw DOMException for trailing pipe selector *|', () => {
      assert.throws(
        () => document.body.matches('*|'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(e.message, 'Invalid selector *|', 'message');
          return true;
        }
      );
    });

    it('should match complex ancestor descendant class chain', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = li3.matches('div.foo ul.bar > li.baz');
      assert.strictEqual(res, true, 'result');
    });

    it('should return false when target class mismatch occurs', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = li3.matches('div.foo ul.bar > li.qux');
      assert.strictEqual(res, false, 'result');
    });

    it('should return true for matching :nth-child(+n) formula', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = li3.matches(':nth-child(+n)');
      assert.strictEqual(res, true, 'result');
    });

    it('should return false for negative :nth-child(-n) formula', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = li1.matches(':nth-child(-n)');
      assert.strictEqual(res, false, 'result');
    });

    it('should match element via negated class in nested :is()', () => {
      const node = document.createElement('div');
      node.classList.add('qux');
      const res = node.matches(':is(:not(:is(.foo, .bar)), .baz)');
      assert.strictEqual(res, true, 'result');
    });

    it('should match element via secondary branch in nested :is()', () => {
      const node = document.createElement('div');
      node.classList.add('baz');
      const res = node.matches(':is(:not(:is(.foo, .bar)), .baz)');
      assert.strictEqual(res, true, 'result');
    });

    it('should return false when element matches excluded class', () => {
      const node = document.createElement('div');
      node.classList.add('bar');
      const res = node.matches(':is(:not(:is(.foo, .bar)), .baz)');
      assert.strictEqual(res, false, 'result');
    });

    it('should evaluate :read-write state on contenteditable', () => {
      const div = document.createElement('div');
      div.setAttribute('contenteditable', 'true');
      const p = document.createElement('p');
      const span = document.createElement('span');
      p.appendChild(span);
      div.appendChild(p);
      assert.strictEqual(
        div.matches(':read-only'),
        false,
        'not match :read-only'
      );
      assert.strictEqual(
        div.matches(':read-write'),
        true,
        'matches :read-write'
      );
      assert.strictEqual(
        span.matches(':read-only'),
        false,
        'not match :read-only'
      );
      assert.strictEqual(
        span.matches(':read-write'),
        true,
        'matches :read-write'
      );
    });
  });

  describe('Element.closest()', () => {
    it('should throw DOMException for invalid closest selector', () => {
      assert.throws(
        () => document.body.closest('*|'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(e.message, 'Invalid selector *|', 'message');
          return true;
        }
      );
    });

    it('should return closest ancestor matching class selector', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = li3.closest('div.foo');
      assert.deepEqual(res, div1, 'result');
    });

    it('should return null when no ancestor matches class name', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = li3.closest('div.foobar');
      assert.deepEqual(res, null, 'result');
    });

    it('should return null safely for unmatched live DOM node', () => {
      const domstr = '<div><button id="test"></button></div>';
      document.body.innerHTML = domstr;
      const node = document.getElementById('test');
      const res = node.closest('.foo');
      assert.deepEqual(res, null, 'result');
      assert.deepEqual(node.ownerDocument, document, 'ownerDocument');
      assert.strictEqual(
        typeof document.createTreeWalker,
        'function',
        'TreeWalker'
      );
      assert.deepEqual(document.defaultView, window, 'window');
    });

    it('should return null for unmatched node in parsed document', () => {
      const domstr =
        '<html><body><div><button id="test"></button></div></body></html>';
      const doc = new window.DOMParser().parseFromString(domstr, 'text/html');
      const node = doc.getElementById('test');
      const res = node.closest('.foo');
      assert.deepEqual(res, null, 'result');
      assert.deepEqual(node.ownerDocument, doc, 'ownerDocument');
      assert.strictEqual(typeof doc.createTreeWalker, 'function', 'TreeWalker');
      assert.deepEqual(doc.defaultView, null, 'defaultView');
      assert.deepEqual(document.defaultView, window, 'window');
    });

    it('should return null for unmatched detached element tree', () => {
      const html = document.createElement('html');
      const body = document.createElement('body');
      const div = document.createElement('div');
      const node = document.createElement('button');
      div.appendChild(node);
      body.appendChild(div);
      html.appendChild(body);
      const res = node.closest('.foo');
      assert.deepEqual(res, null, 'result');
      assert.deepEqual(node.ownerDocument, document, 'ownerDocument');
      assert.deepEqual(html.ownerDocument, document, 'ownerDocument');
      assert.strictEqual(
        typeof document.createTreeWalker,
        'function',
        'TreeWalker'
      );
      assert.deepEqual(document.defaultView, window, 'window');
    });
  });

  describe('Document.querySelector(), Element.querySelector()', () => {
    it('should throw DOMException for invalid document query', () => {
      assert.throws(
        () => document.querySelector('*|'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(e.message, 'Invalid selector *|', 'message');
          return true;
        }
      );
    });

    it('should throw DOMException for invalid element query', () => {
      assert.throws(
        () => document.body.querySelector('*|'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(e.message, 'Invalid selector *|', 'message');
          return true;
        }
      );
    });

    it('should throw DOMException for invalid fragment query', () => {
      const frag = document.createDocumentFragment();
      assert.throws(
        () => frag.querySelector('*|'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(e.message, 'Invalid selector *|', 'message');
          return true;
        }
      );
    });

    it('should throw DOMException for invalid digit class name', () => {
      assert.throws(
        () => document.querySelector('.foo + .123'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(
            e.message,
            'Invalid selector .foo + .123',
            'message'
          );
          return true;
        }
      );
    });

    it('should throw DOMException for digit class in fragment', () => {
      const frag = document.createDocumentFragment();
      assert.throws(
        () => frag.querySelector('.foo + .123'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(
            e.message,
            'Invalid selector .foo + .123',
            'message'
          );
          return true;
        }
      );
    });

    it('should throw DOMException for digit class on element', () => {
      assert.throws(
        () => document.body.querySelector('.foo + .123'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(
            e.message,
            'Invalid selector .foo + .123',
            'message'
          );
          return true;
        }
      );
    });

    it('should query first matching element from document root', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = document.querySelector('.bar');
      assert.deepEqual(res, ul1, 'result');
    });

    it('should return null when no element matches document query', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = document.querySelector('.qux');
      assert.deepEqual(res, null, 'result');
    });

    it('should query first matching descendant within element', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = div1.querySelector('.baz');
      assert.deepEqual(res, li3, 'result');
    });

    it('should return null when descendant query has no match', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = div1.querySelector('.qux');
      assert.deepEqual(res, null, 'result');
    });

    it('should query matching element within DocumentFragment', () => {
      const frag = document.createDocumentFragment();
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      frag.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = frag.querySelector('.baz');
      assert.deepEqual(res, li3, 'result');
    });

    it('should return null for unmatched DocumentFragment query', () => {
      const frag = document.createDocumentFragment();
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      frag.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = frag.querySelector('.qux');
      assert.deepEqual(res, null, 'result');
    });
  });

  describe('Document.querySelectorAll(), Element.querySelectorAll()', () => {
    it('should throw DOMException for invalid document queryAll', () => {
      assert.throws(
        () => document.querySelectorAll('*|'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(e.message, 'Invalid selector *|', 'message');
          return true;
        }
      );
    });

    it('should throw DOMException for invalid element queryAll', () => {
      assert.throws(
        () => document.body.querySelectorAll('*|'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(e.message, 'Invalid selector *|', 'message');
          return true;
        }
      );
    });

    it('should throw DOMException for invalid fragment queryAll', () => {
      const frag = document.createDocumentFragment();
      assert.throws(
        () => frag.querySelectorAll('*|'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(e.message, 'Invalid selector *|', 'message');
          return true;
        }
      );
    });

    it('should throw DOMException for digit class in queryAll', () => {
      assert.throws(
        () => document.querySelectorAll('.foo + .123'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(
            e.message,
            'Invalid selector .foo + .123',
            'message'
          );
          return true;
        }
      );
    });

    it('should throw DOMException for fragment queryAll digit', () => {
      const frag = document.createDocumentFragment();
      assert.throws(
        () => frag.querySelectorAll('.foo + .123'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(
            e.message,
            'Invalid selector .foo + .123',
            'message'
          );
          return true;
        }
      );
    });

    it('should throw DOMException for element queryAll digit', () => {
      assert.throws(
        () => document.body.querySelectorAll('.foo + .123'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(
            e.message,
            'Invalid selector .foo + .123',
            'message'
          );
          return true;
        }
      );
    });

    it('should queryAll odd child elements from document root', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = document.querySelectorAll('li:nth-child(odd)');
      assert.deepEqual(res, [li1, li3, li5], 'result');
    });

    it('should queryAll elements matching formula in :is()', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = document.querySelectorAll(
        'li:is(:nth-child(2n+1), :nth-child(3n+2))'
      );
      assert.deepEqual(res, [li1, li2, li3, li5], 'result');
    });

    it('should queryAll elements matching negated :is() formula', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = document.querySelectorAll(
        'li:not(:is(:nth-child(2n), :nth-child(3n+1)))'
      );
      assert.deepEqual(res, [li3, li5], 'result');
    });

    it('should queryAll elements matching comma-separated list', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = document.querySelectorAll(
        'li:last-child, li:first-child + li'
      );
      assert.deepEqual(res, [li2, li5], 'result');
    });

    it('should return empty array for unmatched document query', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = document.querySelectorAll('.qux');
      assert.deepEqual(res, [], 'result');
    });

    it('should queryAll odd children within scoped element', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = div1.querySelectorAll('li:nth-child(odd)');
      assert.deepEqual(res, [li1, li3, li5], 'result');
    });

    it('should return empty array for unmatched element query', () => {
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      document.body.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = div1.querySelectorAll('.qux');
      assert.deepEqual(res, [], 'result');
    });

    it('should throw DOMException for invalid fragment queryAll', () => {
      const frag = document.createDocumentFragment();
      assert.throws(
        () => frag.querySelectorAll('*|'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(e.message, 'Invalid selector *|', 'message');
          return true;
        }
      );
    });

    it('should queryAll odd children within DocumentFragment', () => {
      const frag = document.createDocumentFragment();
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      frag.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = frag.querySelectorAll('li:nth-child(odd)');
      assert.deepEqual(res, [li1, li3, li5], 'result');
    });

    it('should return empty array for unmatched fragment query', () => {
      const frag = document.createDocumentFragment();
      const div1 = document.createElement('div');
      const div2 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      const li4 = document.createElement('li');
      const li5 = document.createElement('li');
      div1.id = 'div1';
      div2.id = 'div2';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li2.id = 'li2';
      li3.id = 'li3';
      li4.id = 'li4';
      li5.id = 'li5';
      ul1.append(li1, li2, li3, li4, li5);
      div2.appendChild(ul1);
      div1.appendChild(div2);
      frag.appendChild(div1);
      div1.classList.add('foo');
      ul1.classList.add('bar');
      li3.classList.add('baz');
      const res = frag.querySelectorAll('.qux');
      assert.deepEqual(res, [], 'result');
    });

    it('should query child elements iteratively across node list', () => {
      const span = document.createElement('span');
      const span2 = document.createElement('span');
      const elm = document.createElement('p');
      const elm2 = document.createElement('p');
      const body = document.body;
      span.classList.add('bar');
      elm.classList.add('foo');
      elm.appendChild(span);
      span2.classList.add('bar');
      elm2.classList.add('foo');
      elm2.appendChild(span2);
      body.appendChild(elm);
      body.appendChild(elm2);
      const items = document.querySelectorAll('.foo');
      const arr = [];
      for (const item of items) {
        const i = item.querySelector('.bar');
        if (i) {
          arr.push(i);
        }
      }
      assert.deepEqual(arr, [span, span2], 'result');
    });

    it('should return empty array for unmatched complex :is()', () => {
      const res = document.querySelectorAll(
        'p.content[id]:is(:last-child, :only-child)'
      );
      assert.deepEqual(res, [], 'result');
    });

    it('should update :nth-child selector results after DOM mutation', () => {
      const dom = new DOMParser().parseFromString(
        `<root>
          <item id="a"/>
          <item id="b"/>
        </root>`,
        'application/xml'
      );
      const root = dom.documentElement;
      const res1 = root.querySelectorAll('item:nth-child(2)');
      assert.deepEqual(res1, [dom.getElementById('b')]);
      const a = dom.getElementById('a');
      const x = dom.createElement('item');
      root.insertBefore(x, a);
      const res2 = root.querySelectorAll('item:nth-child(2)');
      assert.deepEqual(res2, [dom.getElementById('a')]);
    });

    it('should update :nth-child selector results after class mutation', () => {
      const dom = new DOMParser().parseFromString(
        `<root>
          <item id="a" class="selected"/>
          <item id="b"/>
          <item id="c" class="selected"/>
        </root>`,
        'application/xml'
      );
      const root = dom.documentElement;
      const res1 = root.querySelectorAll('item:nth-child(2 of .selected)');
      assert.deepEqual(res1, [dom.getElementById('c')]);
      const b = dom.getElementById('b');
      b.classList.add('selected');
      const res2 = root.querySelectorAll('item:nth-child(2 of .selected)');
      assert.deepEqual(res2, [dom.getElementById('b')]);
    });

    it('should update :nth-child(n of S) results after class mutations', () => {
      const div1 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      div1.id = 'div1';
      ul1.id = 'ul1';
      li1.id = 'li1';
      li1.classList.add('li');
      li2.classList.add('li');
      li3.id = 'li3';
      li3.classList.add('li');
      ul1.append(li1, li2, li3);
      div1.appendChild(ul1);
      document.body.appendChild(div1);
      const resA = document.querySelectorAll(':nth-child(2 of .li)');
      assert.deepEqual(resA, [li3], 'resA');
      li2.classList.add('li');
      const resB = document.querySelectorAll(':nth-child(2 of .li)');
      assert.deepEqual(resB, [li2], 'resB');
      li2.classList.remove('li');
      const resC = document.querySelectorAll(':nth-child(2 of .li)');
      assert.deepEqual(resC, [li3], 'resC');
      // :is()
      const resIsA = document.querySelectorAll(':nth-child(2 of :is(.li))');
      assert.deepEqual(resIsA, [li3], 'resIsA');
      li2.classList.add('li');
      const resIsB = document.querySelectorAll(':nth-child(2 of :is(.li))');
      assert.deepEqual(resIsB, [li2], 'resIsB');
      li2.classList.remove('li');
      const resIsC = document.querySelectorAll(':nth-child(2 of .li)');
      assert.deepEqual(resIsC, [li3], 'resIsC');
    });

    it('should update :has() results after mutations', () => {
      const div1 = document.createElement('div');
      const ul1 = document.createElement('ul');
      const li1 = document.createElement('li');
      const li2 = document.createElement('li');
      const li3 = document.createElement('li');
      div1.id = 'div1';
      ul1.id = 'ul1';
      li1.id = 'li';
      li2.classList.add('li');
      li3.id = 'li';
      ul1.append(li1, li2, li3);
      div1.appendChild(ul1);
      document.body.appendChild(div1);
      assert.deepEqual(ul1.matches('ul:has(#li)'), true, 'ul1 matches');
      assert.deepEqual(
        document.querySelectorAll('ul:has(#li)'),
        [ul1],
        'ul1 selected'
      );
      const resA = document.querySelectorAll('ul:has(#li.li)');
      assert.deepEqual(resA, [], 'resA');
      li2.id = 'li';
      assert.deepEqual(li2.matches('#li.li'), true, 'li2 matches');
      const resB = document.querySelectorAll('ul:has(#li.li)');
      assert.deepEqual(resB, [ul1], 'resB');
      li2.classList.remove('li');
      assert.deepEqual(li2.matches('#li.li'), false, 'li2 unmatches');
      const resC = document.querySelectorAll('ul:has(#li.li)');
      assert.deepEqual(resC, [], 'resC');
    });

    it('should correctly evaluate :has() involving duplicate IDs', () => {
      const container = document.createElement('div');
      const parent1 = document.createElement('div');
      parent1.className = 'parent';
      const child1 = document.createElement('span');
      child1.id = 'dup';
      parent1.appendChild(child1);
      container.appendChild(parent1);
      document.body.appendChild(container);
      const res1 = [...document.querySelectorAll('.parent:has(div#dup)')];
      assert.deepEqual(res1, [], 'no parent contains div#dup initially');
      const parent2 = document.createElement('div');
      parent2.className = 'parent';
      const child2 = document.createElement('div');
      child2.id = 'dup';
      parent2.appendChild(child2);
      container.appendChild(parent2);
      const res2 = [...document.querySelectorAll('.parent:has(div#dup)')];
      assert.deepEqual(
        res2,
        [parent2],
        'matches parent2 containing div#dup after mutation'
      );
      const res3 = [...document.querySelectorAll('.parent:has(:is(#dup))')];
      assert.deepEqual(
        res3,
        [parent1, parent2],
        'matches both parents with :has(:is(#dup))'
      );
      container.remove();
    });

    it('should match every parent when :has() is given a duplicate ID', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <section><p><b id="dup"></b></p></section>
        <section><p><b id="dup"></b></p></section>
        <section><p><b id="other"></b></p></section>
        <section><p><b id="dup"></b></p></section>`;
      document.body.appendChild(container);
      const [p1, p2, p3, p4] = container.getElementsByTagName('p');
      const domSelector = new DOMSelector(window);
      assert.deepEqual(
        domSelector.querySelectorAll('p:has(#dup)', document),
        [p1, p2, p4],
        ':has(#dup)'
      );
      assert.deepEqual(
        domSelector.querySelectorAll('p:has(> #dup)', document),
        [p1, p2, p4],
        ':has(> #dup)'
      );
      assert.deepEqual(
        domSelector.querySelectorAll('p:not(:has(#dup))', document),
        [p3],
        ':not(:has(#dup))'
      );
      assert.strictEqual(
        domSelector.closest('p:has(#dup)', p4.firstElementChild),
        p4,
        'closest'
      );
      assert.strictEqual(
        domSelector.querySelector('p:has(#dup)', container.children[1]),
        p2,
        'querySelector on an element'
      );
      container.remove();
    });

    it('should correctly match :has(:is(...)) in separate deep trees', () => {
      const container = document.createElement('div');
      const wrapper1 = document.createElement('div');
      const parent1 = document.createElement('div');
      parent1.className = 'deep-parent';
      const child1 = document.createElement('span');
      child1.id = 'deep-dup';
      parent1.appendChild(child1);
      wrapper1.appendChild(parent1);
      const wrapper2 = document.createElement('div');
      const parent2 = document.createElement('div');
      parent2.className = 'deep-parent';
      const child2 = document.createElement('div');
      child2.id = 'deep-dup';
      parent2.appendChild(child2);
      wrapper2.appendChild(parent2);
      container.appendChild(wrapper1);
      container.appendChild(wrapper2);
      document.body.appendChild(container);
      const res = [
        ...document.querySelectorAll('.deep-parent:has(:is(#deep-dup))')
      ];
      assert.deepEqual(
        res,
        [parent1, parent2],
        'matches both deep parents avoiding allowlist clipping'
      );
      container.remove();
    });

    it('should not use ID inside :not() as a seed', () => {
      const container = document.createElement('div');
      const wrapper1 = document.createElement('div');
      const parent1 = document.createElement('div');
      parent1.className = 'not-parent';
      const child1 = document.createElement('span');
      child1.id = 'not-seed';
      parent1.appendChild(child1);
      wrapper1.appendChild(parent1);
      const wrapper2 = document.createElement('div');
      const parent2 = document.createElement('div');
      parent2.className = 'not-parent';
      const child2 = document.createElement('span');
      child2.className = 'other-child';
      parent2.appendChild(child2);
      wrapper2.appendChild(parent2);
      container.appendChild(wrapper1);
      container.appendChild(wrapper2);
      document.body.appendChild(container);
      const res = [
        ...document.querySelectorAll('.not-parent:has(:not(#not-seed))')
      ];
      assert.deepEqual(
        res,
        [parent2],
        'matches parent2 containing elements other than #not-seed'
      );
      container.remove();
    });
  });
});
