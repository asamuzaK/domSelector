/**
 * finder.test.js
 */

/* api */
import { strict as assert } from 'node:assert';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, it } from 'mocha';
import sinon from 'sinon';
import * as cssTree from 'css-tree';

/* test */
import { Finder } from '../src/js/finder.js';

/* constants */
import {
  ATTR_SELECTOR,
  CLASS_SELECTOR,
  IDENT,
  ID_SELECTOR,
  NOT_SUPPORTED_ERR,
  PS_CLASS_SELECTOR,
  PS_ELEMENT_SELECTOR,
  SELECTOR,
  SELECTOR_LIST,
  SYNTAX_ERR,
  TYPE_SELECTOR
} from '../src/js/constant.js';

describe('Finder', () => {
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

  describe('Finder', () => {
    it('should construct Finder instance with window parameter', () => {
      const finder = new Finder(window);
      assert.strictEqual(finder instanceof Finder, true, 'result');
    });

    it('should construct Finder instance with document parameter', () => {
      const finder = new Finder(window, document);
      assert.strictEqual(finder instanceof Finder, true, 'result');
    });
  });

  describe('selectorAST getter', () => {
    it('should return null as initial value and after setup', () => {
      const finder = new Finder(window);
      assert.strictEqual(
        finder.selectorAST,
        null,
        'initial value should be null'
      );
      finder.setup('div', document);
      assert.strictEqual(
        finder.selectorAST,
        null,
        'value after setup should be null'
      );
    });

    it('should populate selectorAST when find() is executed', () => {
      const finder = new Finder(window);
      finder.setup('div#div0', document);
      assert.strictEqual(finder.selectorAST, null, 'null before find()');
      finder.find('all');
      assert.notStrictEqual(
        finder.selectorAST,
        null,
        'selectorAST should be populated after find()'
      );
      assert.strictEqual(
        finder.selectorAST.type,
        'SelectorList',
        'AST type should be SelectorList'
      );
    });
  });

  describe('handle error', () => {
    it('should suppress DOMException syntax error when noexcept is true', () => {
      const err = new DOMException('error', SYNTAX_ERR);
      const finder = new Finder(window);
      finder.setup('*', document, {
        noexcept: true
      });
      assert.doesNotThrow(() => finder.onError(err));
    });

    it('should rethrow TypeError when calling onError handler', () => {
      const err = new TypeError('error');
      const finder = new Finder(window);
      assert.throws(() => finder.onError(err), window.TypeError, 'error');
    });

    it('should rethrow generic Error with custom name property', () => {
      const err = new Error('error');
      err.name = 'UnknownError';
      const finder = new Finder(window);
      assert.throws(() => finder.onError(err), Error, 'error');
    });

    it('should rethrow DOMException when noexcept is not enabled', () => {
      const err = new DOMException('error', SYNTAX_ERR);
      const finder = new Finder(window);
      finder.setup('*', document);
      assert.throws(
        () => finder.onError(err),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(e.message, 'error', 'message');
          return true;
        }
      );
    });

    it('should ignore NOT_SUPPORTED_ERR DOMException silently', () => {
      const err = new window.DOMException('error', NOT_SUPPORTED_ERR);
      const finder = new Finder(window);
      finder.setup('*', document);
      const res = finder.onError(err);
      assert.strictEqual(res, undefined, 'result');
    });

    it('should suppress TypeError when explicit noexcept option set', () => {
      const err = new TypeError('Unexpected type');
      const finder = new Finder(window);
      const res = finder.onError(err, {
        noexcept: true
      });
      assert.strictEqual(res, undefined, 'result');
    });

    it('should output console warning for unsupported error with warn', () => {
      const stubWarn = sinon.stub(console, 'warn');
      const err = new window.DOMException('error', NOT_SUPPORTED_ERR);
      const finder = new Finder(window);
      finder.setup('*', document, {
        warn: true
      });
      const res = finder.onError(err);
      const { called } = stubWarn;
      stubWarn.restore();
      assert.strictEqual(called, true, 'called');
      assert.strictEqual(res, undefined, 'result');
    });
  });

  describe('setup finder', () => {
    it('should return Finder instance when setting up document root', () => {
      const finder = new Finder(window);
      const res = finder.setup('*', document, {
        warn: true
      });
      assert.deepEqual(res, finder, 'result');
    });

    it('should return Finder instance when setup with fragment root', () => {
      const frag = document.createDocumentFragment();
      const finder = new Finder(window);
      const res = finder.setup('*', frag, {
        warn: true
      });
      assert.deepEqual(res, finder, 'result');
    });

    it('should return Finder instance when setup with Element node', () => {
      const node = document.createElement('div');
      const finder = new Finder(window);
      const res = finder.setup('*', node, {
        warn: true
      });
      assert.deepEqual(res, finder, 'result');
    });

    it('should return Finder instance when setting custom options', () => {
      const node = document.createElement('div');
      const finder = new Finder(window);
      const res = finder.setup('*', node, {
        check: true,
        noexcept: true,
        warn: false
      });
      assert.deepEqual(res, finder, 'result');
    });

    it('should return Finder instance when setting jsdom tree options', () => {
      const node = document.createElement('div');
      const finder = new Finder(window, {
        domSymbolTree: {},
        idlUtils: {}
      });
      const res = finder.setup('*', node, {
        domSymbolTree: {}
      });
      assert.deepEqual(res, finder, 'result');
    });
  });

  describe('match selector', () => {
    it('should match class selector against element with class', () => {
      const ast = {
        name: 'foo',
        type: CLASS_SELECTOR
      };
      const node = document.getElementById('div5');
      const finder = new Finder(window);
      finder.setup('.foo', document);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, true, 'result');
    });

    it('should match class selector on appended dynamic Element', () => {
      const ast = {
        name: 'foo',
        type: CLASS_SELECTOR
      };
      const node = document.createElement('div');
      node.classList.add('foo');
      const parent = document.getElementById('div0');
      parent.appendChild(node);
      const finder = new Finder(window);
      finder.setup('.foo', document);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, true, 'result');
    });

    it('should return false when element lacks specified class name', () => {
      const ast = {
        name: 'bar',
        type: CLASS_SELECTOR
      };
      const node = document.createElement('div');
      node.classList.add('foo');
      const parent = document.getElementById('div0');
      parent.appendChild(node);
      const finder = new Finder(window);
      finder.setup('.foo', document);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, false, 'result');
    });

    it('should match ID selector against element with matching id', () => {
      const ast = {
        name: 'div0',
        type: ID_SELECTOR
      };
      const node = document.getElementById('div0');
      const finder = new Finder(window);
      finder.setup('.foo', document);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, true, 'result');
    });

    it('should return false when element ID does not match selector', () => {
      const ast = {
        name: 'foo',
        type: ID_SELECTOR
      };
      const node = document.getElementById('div0');
      const finder = new Finder(window);
      finder.setup('.foo', document);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, false, 'result');
    });

    it('should match ID selector containing escaped whitespace char', () => {
      const ast = {
        name: 'foo\\ bar',
        type: ID_SELECTOR
      };
      const node = document.createElement('div');
      node.setAttribute('id', 'foo bar');
      const parent = document.getElementById('div0');
      parent.appendChild(node);
      const finder = new Finder(window);
      finder.setup('.foo', document);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, true, 'result');
    });

    it('should match attribute selector for present attribute flag', () => {
      const ast = {
        flags: null,
        finder: null,
        name: {
          name: 'hidden',
          type: IDENT
        },
        type: ATTR_SELECTOR,
        value: null
      };
      const node = document.getElementById('span3');
      const finder = new Finder(window);
      finder.setup('[hidden]', document);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, true, 'result');
    });

    it('should match type selector against matching element tagName', () => {
      const ast = {
        name: 'dt',
        type: TYPE_SELECTOR
      };
      const node = document.getElementById('dt1');
      const finder = new Finder(window);
      finder.setup('dt', document);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, true, 'result');
    });

    it('should match pseudo-class selector :is() on target element', () => {
      const ast = {
        children: [
          {
            children: [
              {
                children: [
                  {
                    name: 'ul',
                    type: TYPE_SELECTOR
                  }
                ],
                type: SELECTOR
              }
            ],
            type: SELECTOR_LIST
          }
        ],
        name: 'is',
        type: PS_CLASS_SELECTOR
      };
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup(':is(ul)', document);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, true, 'result');
    });

    it('should throw SYNTAX_ERR for unknown pseudo-element ::foo', () => {
      const ast = {
        children: null,
        name: 'foo',
        type: PS_ELEMENT_SELECTOR
      };
      const node = document.documentElement;
      const finder = new Finder(window);
      finder.setup('::foo', node);
      assert.throws(
        () => finder.matchSelector(ast, node),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, SYNTAX_ERR, 'name');
          assert.strictEqual(
            e.message,
            'Unknown pseudo-element ::foo',
            'message'
          );
          return true;
        }
      );
    });

    it('should return false for pseudo-element without check mode', () => {
      const ast = {
        children: null,
        name: 'before',
        type: PS_ELEMENT_SELECTOR
      };
      const node = document.documentElement;
      const finder = new Finder(window);
      finder.setup('::before', node);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, false, 'result');
    });

    it('should match pseudo-element ::before when check mode is on', () => {
      const ast = {
        children: null,
        name: 'before',
        type: PS_ELEMENT_SELECTOR
      };
      const node = document.documentElement;
      const finder = new Finder(window);
      finder.setup('::before', node, {
        check: true
      });
      const res = finder.matchSelector(ast, node, {
        check: true
      });
      assert.strictEqual(res, true, 'result');
    });

    it('should output console warning for pseudo-element with warn', () => {
      const ast = {
        children: null,
        name: 'before',
        type: PS_ELEMENT_SELECTOR
      };
      const node = document.documentElement;
      const stubWarn = sinon.stub(console, 'warn');
      const finder = new Finder(window);
      finder.setup('::before', node, {
        warn: true
      });
      const res = finder.matchSelector(ast, node, {
        warn: true
      });
      const { called } = stubWarn;
      stubWarn.restore();
      assert.strictEqual(called, true, 'called');
      assert.strictEqual(res, false, 'result');
    });

    it('should match :host(#id) pseudo-class against shadow root', () => {
      const ast = {
        children: [
          {
            children: [
              {
                loc: null,
                name: 'baz',
                type: ID_SELECTOR
              }
            ],
            loc: null,
            type: SELECTOR
          }
        ],
        name: 'host',
        type: PS_CLASS_SELECTOR
      };
      const html = `
        <template id="template">
          <div>
            <slot id="foo" name="bar">Foo</slot>
          </div>
        </template>
        <my-element id="baz">
          <span id="qux" slot="foo">Qux</span>
        </my-element>
      `;
      const container = document.getElementById('div0');
      container.innerHTML = html;
      class MyElement extends window.HTMLElement {
        constructor() {
          super();
          const shadowRoot = this.attachShadow({ mode: 'open' });
          const template = document.getElementById('template');
          shadowRoot.appendChild(template.content.cloneNode(true));
        }
      }
      window.customElements.define('my-element', MyElement);
      const host = document.getElementById('baz');
      const node = host.shadowRoot;
      const finder = new Finder(window);
      finder.setup(':host(#baz) div', node);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, true, 'result');
    });

    it('should return false for :host(#id) when host ID mismatches', () => {
      const ast = {
        children: [
          {
            children: [
              {
                loc: null,
                name: 'foobar',
                type: ID_SELECTOR
              }
            ],
            loc: null,
            type: SELECTOR
          }
        ],
        name: 'host',
        type: PS_CLASS_SELECTOR
      };
      const html = `
        <template id="template">
          <div>
            <slot id="foo" name="bar">Foo</slot>
          </div>
        </template>
        <my-element id="baz">
          <span id="qux" slot="foo">Qux</span>
        </my-element>
      `;
      const container = document.getElementById('div0');
      container.innerHTML = html;
      class MyElement extends window.HTMLElement {
        constructor() {
          super();
          const shadowRoot = this.attachShadow({ mode: 'open' });
          const template = document.getElementById('template');
          shadowRoot.appendChild(template.content.cloneNode(true));
        }
      }
      window.customElements.define('my-element', MyElement);
      const host = document.getElementById('baz');
      const node = host.shadowRoot;
      const finder = new Finder(window);
      finder.setup(':host(#foobar) div', node);
      const res = finder.matchSelector(ast, node);
      assert.strictEqual(res, false, 'result');
    });
  });

  describe('find entry nodes (via public API)', () => {
    it('should find pseudo-element and return match info with check', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('#ul1::before', node, { check: true });
      const res = finder.find('self');
      assert.strictEqual(res.match, true, 'match');
      assert.strictEqual(res.pseudoElement, '::before', 'pseudoElement');
    });

    it('should return false match for pseudo-element on wrong node', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('#ul1::before', node, { check: true });
      const res = finder.find('self');
      assert.strictEqual(res.match, false, 'match');
    });

    it('should find standalone pseudo-element with check mode on', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('::before', node, { check: true });
      const res = finder.find('self');
      assert.strictEqual(res.match, true, 'match');
      assert.strictEqual(res.pseudoElement, '::before', 'pseudoElement');
    });

    it('should return empty array for standalone pseudo mismatch', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('::before', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should find element by ID selector from document scope', () => {
      const finder = new Finder(window);
      finder.setup('#ul1', document);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('ul1')], 'nodes');
    });

    it('should find target element by ID selector from self scope', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('#ul1', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should return empty result for mismatched ID on self node', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('#ul1', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should find ancestor element matching ID in lineal search', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('#ul1', node);
      const res = finder.find('lineal');
      assert.deepEqual([...res], [document.getElementById('ul1')], 'nodes');
    });

    it('should find element matching compound ID and class selector', () => {
      const finder = new Finder(window);
      finder.setup('#li1.li', document);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('li1')], 'nodes');
    });

    it('should find element matching compound ID in fragment scope', () => {
      const parent = document.createElement('ul');
      const node = document.createElement('li');
      node.id = 'li1';
      node.classList.add('li');
      parent.appendChild(node);
      const finder = new Finder(window);
      finder.setup('#li1.li', parent);
      const res = finder.find('first');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should return empty array when compound ID class fails', () => {
      const finder = new Finder(window);
      finder.setup('#li1.foobar', document);
      const res = finder.find('first');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should find element matching type and ID compound selector', () => {
      const finder = new Finder(window);
      finder.setup('ul#ul1', document);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('ul1')], 'nodes');
    });

    it('should return empty result for non-existent ID selector', () => {
      const finder = new Finder(window);
      finder.setup('#foobar', document);
      const res = finder.find('first');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should find element by ID selector within DocumentFragment', () => {
      const frag = document.createDocumentFragment();
      const node = document.createElement('div');
      node.id = 'foobar';
      frag.appendChild(node);
      const finder = new Finder(window);
      finder.setup('#foobar', frag);
      const res = finder.find('first');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should exclude context node when searching descendants by ID', () => {
      const node = document.createElement('div');
      node.id = 'foobar';
      const parent = document.getElementById('div0');
      parent.appendChild(node);
      const finder = new Finder(window);
      finder.setup('#foobar', node);
      const res = finder.find('all'); // Evaluates children, so context node is excluded
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should find element matching ID combined with pseudo-class', () => {
      const finder = new Finder(window);
      finder.setup('#li1:first-child', document);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('li1')], 'nodes');
    });

    it('should find first matching child element by class name', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('.li', node);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('li1')], 'nodes');
    });

    it('should find all matching descendant elements by class name', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('.li', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res],
        [
          document.getElementById('li1'),
          document.getElementById('li2'),
          document.getElementById('li3')
        ],
        'nodes'
      );
    });

    it('should find all matching elements by class from document', () => {
      const finder = new Finder(window);
      finder.setup('.li', document);
      const res = finder.find('all');
      assert.deepEqual(
        [...res],
        [
          document.getElementById('li1'),
          document.getElementById('li2'),
          document.getElementById('li3')
        ],
        'nodes'
      );
    });

    it('should find all class elements within DocumentFragment', () => {
      const frag = document.createDocumentFragment();
      const parent = document.createElement('div');
      parent.classList.add('foo');
      const node = document.createElement('div');
      node.classList.add('foo');
      parent.appendChild(node);
      frag.appendChild(parent);
      const finder = new Finder(window);
      finder.setup('.foo', frag);
      const res = finder.find('all');
      assert.deepEqual([...res], [parent, node], 'nodes');
    });

    it('should find all elements matching type and class compound', () => {
      const finder = new Finder(window);
      finder.setup('li.li', document);
      const res = finder.find('all');
      assert.deepEqual(
        [...res],
        [
          document.getElementById('li1'),
          document.getElementById('li2'),
          document.getElementById('li3')
        ],
        'nodes'
      );
    });

    it('should match current node by class name in self scope', () => {
      const node = document.getElementById('dd2');
      const finder = new Finder(window);
      finder.setup('.dd', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should return empty array for class mismatch in self scope', () => {
      const node = document.getElementById('span2');
      const finder = new Finder(window);
      finder.setup('.dd', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should find ancestor element by class name in lineal scope', () => {
      const node = document.getElementById('span2');
      const finder = new Finder(window);
      finder.setup('.dd', node);
      const res = finder.find('lineal');
      assert.deepEqual([...res], [document.getElementById('dd2')], 'nodes');
    });

    it('should return empty array for class mismatch in lineal', () => {
      const node = document.getElementById('span2');
      const finder = new Finder(window);
      finder.setup('.li', node);
      const res = finder.find('lineal');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should return empty array when no child matches class', () => {
      const node = document.getElementById('dd1');
      const finder = new Finder(window);
      finder.setup('.dd', node);
      const res = finder.find('first'); // Expects descendant, none exist
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should match current node by element tag in self scope', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('ul', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should return empty array for tag mismatch in self scope', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('ul', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should find ancestor element by tag name in lineal scope', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('ul', node);
      const res = finder.find('lineal');
      assert.deepEqual([...res], [document.getElementById('ul1')], 'nodes');
    });

    it('should find descendant element matching space combinator', () => {
      const finder = new Finder(window);
      finder.setup('ul li', document);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('li1')], 'nodes');
    });

    it('should return empty array for tag mismatch in lineal search', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('ol', node);
      const res = finder.find('lineal');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should find first descendant element matching tag selector', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('li', node);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('li1')], 'nodes');
    });

    it('should find elements matching structural :last-child', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('li:last-child', node);
      const res = finder.find('all');
      assert.deepEqual([...res], [document.getElementById('li3')], 'nodes');
    });

    it('should find elements matching structural :first-child', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('li:first-child', node);
      const res = finder.find('all');
      assert.deepEqual([...res], [document.getElementById('li1')], 'nodes');
    });

    it('should return empty when children lack :first-child tag', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('li:first-child', node);
      const res = finder.find('first'); // Evaluates children
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should return empty when self node lacks :first-child tag', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('dd:first-child', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should find element matching class and :last-child pseudo', () => {
      const finder = new Finder(window);
      finder.setup('li.li:last-child', document);
      const res = finder.find('all');
      assert.deepEqual([...res], [document.getElementById('li3')], 'nodes');
    });

    it('should find element matching adjacent sibling class chain', () => {
      const finder = new Finder(window);
      finder.setup('li.li:first-child + li.li', document);
      const res = finder.find('all');
      assert.deepEqual([...res], [document.getElementById('li2')], 'nodes');
    });

    it('should find element matching chained multiple class names', () => {
      const frag = document.createDocumentFragment();
      const parent = document.createElement('div');
      parent.classList.add('foo', 'bar');
      const node = document.createElement('div');
      node.classList.add('foo');
      parent.appendChild(node);
      frag.appendChild(parent);
      const finder = new Finder(window);
      finder.setup('.foo.bar', frag);
      const res = finder.find('all');
      assert.deepEqual([...res], [parent], 'nodes');
    });

    it('should return empty result for non-existent class query', () => {
      const finder = new Finder(window);
      finder.setup('.foobar', document);
      const res = finder.find('all');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should find elements by tag name within DocumentFragment', () => {
      const frag = document.createDocumentFragment();
      const node = document.createElement('div');
      frag.appendChild(node);
      const finder = new Finder(window);
      finder.setup('div', frag);
      const res = finder.find('all');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should find descendant elements by tag name under parent', () => {
      const parent = document.createElement('div');
      const node = document.createElement('div');
      parent.appendChild(node);
      const finder = new Finder(window);
      finder.setup('div', parent);
      const res = finder.find('all');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should return empty result when target element has no child', () => {
      const parent = document.createElement('div');
      parent.classList.add('foo');
      const node = document.createElement('div');
      node.classList.add('foo');
      parent.appendChild(node);
      const finder = new Finder(window);
      finder.setup('.foo', node);
      const res = finder.find('all');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should return empty result for unmatched tag in fragment', () => {
      const frag = document.createDocumentFragment();
      const node = document.createElement('div');
      frag.appendChild(node);
      const finder = new Finder(window);
      finder.setup('p', frag);
      const res = finder.find('all');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should match current element for :first-child in self mode', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup(':first-child', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should match self node for attribute and pseudo-class', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('[class]:first-child', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should resolve :first-child from pending item queue', () => {
      const finder = new Finder(window);
      finder.setup(':first-child', document);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.documentElement], 'nodes');
    });

    it('should find descendant node matching :host div selector', () => {
      const html = `
        <template id="template">
          <div>
            <slot id="foo" name="bar">Foo</slot>
          </div>
        </template>
        <my-element id="baz">
          <span id="qux" slot="foo">Qux</span>
        </my-element>
      `;
      const container = document.getElementById('div0');
      container.innerHTML = html;
      class MyElement extends window.HTMLElement {
        constructor() {
          super();
          const shadowRoot = this.attachShadow({ mode: 'open' });
          const template = document.getElementById('template');
          shadowRoot.appendChild(template.content.cloneNode(true));
        }
      }
      if (!window.customElements.get('my-element')) {
        window.customElements.define('my-element', MyElement);
      }
      const host = document.getElementById('baz');
      const node = host.shadowRoot;
      const finder = new Finder(window);
      finder.setup(':host div', node);
      const res = finder.find('first');
      assert.deepEqual([...res], [node.querySelector('div')], 'nodes');
    });

    it('should find descendant node matching :host(#id) div pattern', () => {
      const html = `
        <template id="template">
          <div>
            <slot id="foo" name="bar">Foo</slot>
          </div>
        </template>
        <my-element id="baz">
          <span id="qux" slot="foo">Qux</span>
        </my-element>
      `;
      const container = document.getElementById('div0');
      container.innerHTML = html;
      class MyElement extends window.HTMLElement {
        constructor() {
          super();
          const shadowRoot = this.attachShadow({ mode: 'open' });
          const template = document.getElementById('template');
          shadowRoot.appendChild(template.content.cloneNode(true));
        }
      }
      if (!window.customElements.get('my-element')) {
        window.customElements.define('my-element', MyElement);
      }
      const host = document.getElementById('baz');
      const node = host.shadowRoot;
      const finder = new Finder(window);
      finder.setup(':host(#baz) div', node);
      const res = finder.find('first');
      assert.deepEqual([...res], [node.querySelector('div')], 'nodes');
    });

    it('should match shadow root context for :host(#id) selector', () => {
      const html = `
        <template id="template">
          <div>
            <slot id="foo" name="bar">Foo</slot>
          </div>
        </template>
        <my-element id="baz">
          <span id="qux" slot="foo">Qux</span>
        </my-element>
      `;
      const container = document.getElementById('div0');
      container.innerHTML = html;
      class MyElement extends window.HTMLElement {
        constructor() {
          super();
          const shadowRoot = this.attachShadow({ mode: 'open' });
          const template = document.getElementById('template');
          shadowRoot.appendChild(template.content.cloneNode(true));
        }
      }
      if (!window.customElements.get('my-element')) {
        window.customElements.define('my-element', MyElement);
      }
      const host = document.getElementById('baz');
      const node = host.shadowRoot;
      const finder = new Finder(window);
      finder.setup(':host(#baz)', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should return empty result for :host:is() with invalid ID', () => {
      const html = `
        <template id="template">
          <div id="foobar">
            <slot id="foo" name="bar">Foo</slot>
          </div>
        </template>
        <my-element id="baz">
          <span id="qux" slot="foo">Qux</span>
        </my-element>
      `;
      const container = document.getElementById('div0');
      container.innerHTML = html;
      class MyElement extends window.HTMLElement {
        constructor() {
          super();
          const shadowRoot = this.attachShadow({ mode: 'open' });
          const template = document.getElementById('template');
          shadowRoot.appendChild(template.content.cloneNode(true));
        }
      }
      if (!window.customElements.get('my-element')) {
        window.customElements.define('my-element', MyElement);
      }
      const host = document.getElementById('baz');
      const node = host.shadowRoot;
      const finder = new Finder(window);
      // Targeting non-existent host ID
      finder.setup(':host:is(#foobar)', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should match shadow root context for :host:has() selector', () => {
      const html = `
        <template id="template">
          <div id="foobar">
            <slot id="foo" name="bar">Foo</slot>
          </div>
        </template>
        <my-element id="baz">
          <span id="qux" slot="foo">Qux</span>
        </my-element>
      `;
      const container = document.getElementById('div0');
      container.innerHTML = html;
      class MyElement extends window.HTMLElement {
        constructor() {
          super();
          const shadowRoot = this.attachShadow({ mode: 'open' });
          const template = document.getElementById('template');
          shadowRoot.appendChild(template.content.cloneNode(true));
        }
      }
      if (!window.customElements.get('my-element')) {
        window.customElements.define('my-element', MyElement);
      }
      const host = document.getElementById('baz');
      const node = host.shadowRoot;
      const finder = new Finder(window);
      finder.setup(':host:has(#foobar)', host);
      const res = finder.find('self');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should match shadow root for :host:has():host-context()', () => {
      const html = `
        <template id="template">
          <div id="foobar">
            <slot id="foo" name="bar">Foo</slot>
          </div>
        </template>
        <my-element id="baz">
          <span id="qux" slot="foo">Qux</span>
        </my-element>
      `;
      const container = document.getElementById('div0');
      container.innerHTML = html;
      class MyElement extends window.HTMLElement {
        constructor() {
          super();
          const shadowRoot = this.attachShadow({ mode: 'open' });
          const template = document.getElementById('template');
          shadowRoot.appendChild(template.content.cloneNode(true));
        }
      }
      if (!window.customElements.get('my-element')) {
        window.customElements.define('my-element', MyElement);
      }
      const host = document.getElementById('baz');
      const node = host.shadowRoot;
      const finder = new Finder(window);
      finder.setup(':host:has(#foobar):host-context(#div0)', host);
      const res = finder.find('self');
      assert.deepEqual([...res], [node], 'nodes');
    });

    it('should not find shadow root from its host for :host:has()', () => {
      const host = document.getElementById('div0');
      host.attachShadow({ mode: 'open' }).innerHTML = '<div id="foobar"></div>';
      const finder = new Finder(window);
      finder.setup(':host:has(#foobar)', host);
      const res = finder.find('all');
      assert.deepEqual([...res], [], 'nodes');
    });

    it('should return empty array when search hits boundary node', () => {
      const node = document.getElementById('div6');
      const finder = new Finder(window);
      finder.setup('p *', node);
      const res = finder.find('first');
      assert.deepEqual([...res], [], 'result');
    });
  });

  describe('find matched nodes', () => {
    it('should find all elements matching comma selector list', () => {
      const finder = new Finder(window);
      finder.setup('li:last-child, li:first-child + li', document);
      const res = finder.find('all');
      assert.deepEqual(
        [...res],
        [document.getElementById('li2'), document.getElementById('li3')],
        'result'
      );
    });

    it('should match self element against comma selector list', () => {
      const node = document.getElementById('li2');
      const finder = new Finder(window);
      finder.setup('li:last-child, li:first-child + li', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [node], 'result');
    });

    it('should return empty array for non-matching comma list', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('li:last-child, li:first-child + li', node);
      const res = finder.find('self');
      assert.deepEqual([...res], [], 'result');
    });

    it('should return empty result for failed nth-child chain', () => {
      const finder = new Finder(window);
      finder.setup('ul:nth-child(2) > li, li:nth-child(4) + li', document);
      const res = finder.find('all');
      assert.deepEqual([...res], [], 'result');
    });

    it('should find first element matching general sibling list', () => {
      const finder = new Finder(window);
      finder.setup('ol > .li ~ li, ul > .li ~ li', document);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('li2')], 'result');
    });

    it('should find first descendant tag element under root node', () => {
      const root = document.createElement('div');
      const div = document.createElement('div');
      const p = document.createElement('p');
      const span = document.createElement('span');
      const span2 = document.createElement('span');
      p.appendChild(span);
      p.appendChild(span2);
      div.appendChild(p);
      root.appendChild(div);
      const finder = new Finder(window);
      finder.setup('span', root);
      const res = finder.find('first');
      assert.deepEqual([...res], [span], 'result');
    });

    it('should find all descendant elements under root node', () => {
      const root = document.createElement('div');
      const div = document.createElement('div');
      const p = document.createElement('p');
      const span = document.createElement('span');
      const span2 = document.createElement('span');
      p.appendChild(span);
      p.appendChild(span2);
      div.appendChild(p);
      root.appendChild(div);
      const finder = new Finder(window);
      finder.setup('span', root);
      const res = finder.find('all');
      assert.deepEqual([...res], [span, span2], 'result');
    });

    it('should find first descendant element matching child chain', () => {
      const root = document.createElement('div');
      const div = document.createElement('div');
      const p = document.createElement('p');
      const span = document.createElement('span');
      const span2 = document.createElement('span');
      p.appendChild(span);
      p.appendChild(span2);
      div.appendChild(p);
      root.appendChild(div);
      const finder = new Finder(window);
      finder.setup('div > p > span', root);
      const res = finder.find('first');
      assert.deepEqual([...res], [span], 'result');
    });

    it('should find all descendant elements matching child chain', () => {
      const root = document.createElement('div');
      const div = document.createElement('div');
      const p = document.createElement('p');
      const span = document.createElement('span');
      const span2 = document.createElement('span');
      p.appendChild(span);
      p.appendChild(span2);
      div.appendChild(p);
      root.appendChild(div);
      const finder = new Finder(window);
      finder.setup('div > p > span', root);
      const res = finder.find('all');
      assert.deepEqual([...res], [span, span2], 'result');
    });

    it('should return empty result for un-triggered :active state', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('li:active', node);
      const res = finder.find('all');
      assert.deepEqual([...res], [], 'result');
    });

    it('should find elements matching complex negated sibling chain', () => {
      const parent = document.getElementById('div0');
      const div = document.createElement('div');
      const div2 = document.createElement('div');
      const span = document.createElement('span');
      const span2 = document.createElement('span');
      const span3 = document.createElement('span');
      const span4 = document.createElement('span');
      const span5 = document.createElement('span');
      const span6 = document.createElement('span');
      const span7 = document.createElement('span');
      const span8 = document.createElement('span');
      div.id = 'div01';
      div.classList.add('foobar');
      div.appendChild(span);
      div.appendChild(span2);
      div.appendChild(span3);
      div.appendChild(span4);
      div2.id = 'div02';
      div2.classList.add('foobar');
      div2.appendChild(span5);
      div2.appendChild(span6);
      div2.appendChild(span7);
      div2.appendChild(span8);
      parent.append(div, div2);
      const finder = new Finder(window);
      finder.setup('.foobar > :not([hidden]) ~ :not([hidden])', parent);
      const res = finder.find('all');
      assert.deepEqual(
        [...res],
        [span2, span3, span4, span6, span7, span8],
        'result'
      );
    });

    it('should return match result object for li::before check', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('li::before', node, {
        check: true
      });
      const res = finder.find('self');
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

    it('should return match result object for double pseudo-element', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('li.li::before::marker', node, {
        check: true
      });
      const res = finder.find('self');
      assert.deepEqual(
        res,
        {
          ast: cssTree.parse('li.li::before::marker', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: '::before::marker'
        },
        'result'
      );
    });

    it('should return match result object without pseudo-element', () => {
      const node = document.getElementById('li1');
      const finder = new Finder(window);
      finder.setup('li', node, {
        check: true
      });
      const res = finder.find('self');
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

    it('should merge and sort node collections from multiple branches', () => {
      const finder = new Finder(window);
      finder.setup('p, span', document);
      const res = finder.find('all');
      assert.strictEqual(
        res.size,
        12,
        'should merge and collect all nodes from multiple branches'
      );
    });

    it('should execute fast path traversal for single sorted branch', () => {
      const node = document.getElementById('div1');
      const finder = new Finder(window);
      finder.setup('div', node);
      const res = finder.find('all');
      assert.strictEqual(res.has(node), false, 'excludes context node');
      assert.strictEqual(
        res.has(document.getElementById('div2')),
        true,
        'includes descendant node'
      );
      assert.strictEqual(res.size, 6, 'div2, div3, div4, div5, div6, div7');
    });

    it('should convert single sorted branch results directly to Set', () => {
      const finder = new Finder(window);
      finder.setup('div', document);
      const res = finder.find('all');
      assert.strictEqual(
        res.has(document.getElementById('div0')),
        true,
        'includes div0 from document root'
      );
      assert.strictEqual(
        res.has(document.getElementById('div1')),
        true,
        'includes div1'
      );
    });

    it('should evaluate single unsorted branch using TreeWalker', () => {
      const node = document.getElementById('dl1');
      const finder = new Finder(window);
      finder.setup('[hidden]', node);
      const res = finder.find('all');
      assert.strictEqual(
        res.size,
        2,
        'matches elements using TreeWalker fallback'
      );
      assert.strictEqual(
        res.has(document.getElementById('span1')),
        true,
        'includes span1'
      );
      assert.strictEqual(
        res.has(document.getElementById('span3')),
        true,
        'includes span3'
      );
    });

    it('should filter and merge matching nodes across branches', () => {
      const finder = new Finder(window);
      finder.setup('ol, ul', document);
      const res = finder.find('all');
      assert.strictEqual(res.size, 1, 'matches only the second branch');
      assert.strictEqual(
        res.has(document.getElementById('ul1')),
        true,
        'includes ul1'
      );
    });

    it('should advance refNode on branch failure without duplicates', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <div class="parent">
          <div>
            <div class="parent">
              <div>
                <div class="parent">
                  <div class="child">
                    <span class="target"></span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(container);
      const finder = new Finder(window);
      finder.setup('.parent > .child > .target', document);
      const res = finder.find('first');
      assert.deepEqual(
        [...res],
        [container.querySelector('.target')],
        'result'
      );
      document.body.removeChild(container);
    });

    it('should stop node traversal upon reaching boundary node', () => {
      const node = document.getElementById('p5');
      const finder = new Finder(window);
      finder.setup('h1 *', node);
      const res = finder.find('first');
      assert.deepEqual([...res], [], 'result');
    });

    for (const [selector, ancestorIds] of [
      ['[data-rootownerid]', ['inner']],
      ['.container [data-rootownerid]', ['inner', 'outer']]
    ]) {
      it(`should check lineal ancestors for ${selector}`, () => {
        document.body.innerHTML = `
          <div class="container">
            <div id="outer" data-rootownerid>
              <div id="inner" data-rootownerid data-active>
                <span id="target"></span>
              </div>
            </div>
          </div>
        `;
        const finder = new Finder(window);
        finder.setup(selector, document.getElementById('target'));
        const spy = sinon.spy(finder, 'matchLeaves');
        const res = finder.find('lineal');
        assert.ok(res instanceof Set, 'returns a Set');
        assert.strictEqual(res.size, 1, 'size');
        assert.deepEqual(
          [...res],
          [document.getElementById('inner')],
          'result'
        );
        for (const id of ['inner', 'outer']) {
          assert.strictEqual(
            spy.calledWith(sinon.match.any, document.getElementById(id)),
            ancestorIds.includes(id),
            `checks ${id}`
          );
        }
      });
    }
  });

  describe('Tests for trailing universal selectors', () => {
    it('should expand single trailing universal child combinator for all matches', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res],
        [
          document.getElementById('li1'),
          document.getElementById('li2'),
          document.getElementById('li3')
        ],
        'result'
      );
    });

    it('should expand trailing universal across sibling and child combinators', () => {
      const node = document.getElementById('div3');
      const finder = new Finder(window);
      finder.setup('#div2 + div > dl > *', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res],
        [
          document.getElementById('dt1'),
          document.getElementById('dd1'),
          document.getElementById('dt2'),
          document.getElementById('dd2'),
          document.getElementById('dt3'),
          document.getElementById('dd3')
        ],
        'result'
      );
    });

    it('should expand trailing universal on disconnected tree root', () => {
      const div = document.createElement('div');
      const p1 = document.createElement('p');
      const p2 = document.createElement('p');
      div.append(p1, p2);
      const finder = new Finder(window);
      finder.setup('div > *', div);
      const res = finder.find('all');
      assert.deepEqual([...res], [p1, p2], 'result');
    });

    it('should expand descendant and sibling universal combinations', () => {
      const node = document.getElementById('div4');
      const finder = new Finder(window);
      finder.setup('#div4 > .foo ~ .baz > *', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res],
        [
          document.getElementById('p7'),
          document.getElementById('p8'),
          document.getElementById('p9')
        ],
        'result'
      );
    });

    it('should return first resolved universal target for TARGET_FIRST', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *', node);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('li1')], 'result');
    });

    it('should return empty set when trailing universal has no targets', () => {
      const node = document.getElementById('div0');
      const finder = new Finder(window);
      finder.setup('#div0 > *', node);
      const res = finder.find('all');
      assert.deepEqual([...res], [], 'result');
    });

    it('should invoke branch processing for trailing universal selectors', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *', node);
      const spyAll = sinon.spy(finder, 'processComplexBranchAll');
      const res = finder.find('all');
      assert.strictEqual(
        spyAll.called || res.size > 0,
        true,
        'expected branch processing or resolved universal nodes'
      );
      spyAll.restore();
    });

    it('should preserve document order for multiple universal branches', () => {
      const node = document.getElementById('div1');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *, #div2 + div > dl > *', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res].map(el => el.id),
        ['li1', 'li2', 'li3', 'dt1', 'dd1', 'dt2', 'dd2', 'dt3', 'dd3']
      );
    });

    it('should append all resolved universal nodes for TARGET_ALL', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res].map(el => el.id),
        ['li1', 'li2', 'li3']
      );
    });

    it('should union resolved universal nodes across multiple candidate elements', () => {
      const node = document.getElementById('div4');
      const finder = new Finder(window);
      finder.setup('#div4 > div > *', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res].map(el => el.id),
        ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9']
      );
    });

    it('should append only the first resolved universal node for TARGET_FIRST', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *', node);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('li1')]);
    });

    it('should return empty set when resolved universal map has no entry or empty set', () => {
      const node = document.getElementById('div0');
      const finder = new Finder(window);
      finder.setup('#div0 > *', node);
      const resAll = finder.find('all');
      const resFirst = finder.find('first');
      assert.deepEqual([...resAll], []);
      assert.deepEqual([...resFirst], []);
    });

    it('should handle empty Set.prototype.union fallback safely when targetNodes is non-empty', () => {
      const node = document.getElementById('div1');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *, #div0 > *', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res].map(el => el.id),
        ['li1', 'li2', 'li3']
      );
    });

    it('should resolve all universal targets for TARGET_ALL', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res].map(el => el.id),
        ['li1', 'li2', 'li3']
      );
    });

    it('should resolve only the first universal target for TARGET_FIRST', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *', node);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('li1')]);
    });

    it('should return empty set when no universal targets exist', () => {
      const node = document.getElementById('div0');
      const finder = new Finder(window);
      finder.setup('#div0 > *', node);
      assert.deepEqual([...finder.find('all')], []);
      assert.deepEqual([...finder.find('first')], []);
    });

    it('should merge resolved universals with an empty branch in TARGET_ALL', () => {
      const node = document.getElementById('div1');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *, #div0 > *', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res].map(el => el.id),
        ['li1', 'li2', 'li3']
      );
    });

    it('should filter candidates with 1-level universal expansion', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res].map(el => el.id),
        ['li1', 'li2', 'li3']
      );
    });

    it('should filter candidates with 2-level universal expansion', () => {
      const container = document.createElement('div');
      container.id = 'univ-2level';
      container.innerHTML = `
        <section class="wrap">
          <div class="box"><p id="u1"></p></div>
          <div class="empty"></div>
          <span class="leaf" id="u2"></span>
        </section>
      `;
      document.body.appendChild(container);
      try {
        const finder = new Finder(window);
        finder.setup('#univ-2level > .wrap > * > *', container);
        const res = finder.find('all');
        assert.deepEqual(
          [...res].map(el => el.id),
          ['u1']
        );
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should expand descendant and sibling combinators in #filterNodes', () => {
      const container = document.createElement('div');
      container.id = 'univ-combos';
      container.innerHTML = `
        <div class="a"></div>
        <div class="b"><span id="c1"></span><span id="c2"></span></div>
        <div class="c"><em id="c3"></em></div>
      `;
      document.body.appendChild(container);
      try {
        const finder = new Finder(window);
        finder.setup('#univ-combos > .a + * > *', container);
        const resAll = finder.find('all');
        assert.deepEqual(
          [...resAll].map(el => el.id),
          ['c1', 'c2']
        );
        const finderFirst = new Finder(window);
        finderFirst.setup('#univ-combos > .a ~ * > *', container);
        const resFirst = finderFirst.find('first');
        assert.deepEqual([...resFirst], [container.querySelector('#c1')]);
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should exclude candidates whose universal expansion is empty', () => {
      const node = document.getElementById('div0');
      const finder = new Finder(window);
      finder.setup('#div0 > * > *', node);
      assert.deepEqual([...finder.find('all')], []);
      assert.deepEqual([...finder.find('first')], []);
    });

    it('should invoke #filterNodes from #processPendingItems for pending twigs', () => {
      const container = document.createElement('div');
      container.id = 'univ-pending';
      container.innerHTML = `
        <div data-pending="1"><span id="p-a"></span></div>
        <div data-pending="2"></div>
      `;
      document.body.appendChild(container);
      try {
        const finder = new Finder(window);
        finder.setup('[data-pending] > *', container);
        const res = finder.find('all');
        assert.deepEqual(
          [...res].map(el => el.id),
          ['p-a']
        );
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should skip candidates when combo1 universal expansion yields no elements', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > * > *', node);
      assert.deepEqual([...finder.find('all')], []);
      assert.deepEqual([...finder.find('first')], []);
    });

    it('should keep only candidates with targets after combo1 expansion', () => {
      const container = document.createElement('div');
      container.id = 'univ-combo1-empty';
      container.innerHTML = `
        <section class="branch">
          <div class="leaf-only"></div>
          <div class="with-grandchild"><span id="gc1"></span></div>
        </section>
      `;
      document.body.appendChild(container);
      try {
        const finder = new Finder(window);
        finder.setup('#univ-combo1-empty > .branch > * > *', container);
        const res = finder.find('all');
        assert.deepEqual(
          [...res].map(el => el.id),
          ['gc1']
        );
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should expand child combinator (>) for all and first targets', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *', node);
      assert.deepEqual(
        [...finder.find('all')].map(el => el.id),
        ['li1', 'li2', 'li3']
      );
      assert.deepEqual(
        [...finder.find('first')],
        [document.getElementById('li1')]
      );
    });

    it('should expand descendant combinator ( ) in pre-order DFS', () => {
      const container = document.createElement('div');
      container.id = 'step-desc';
      container.innerHTML = `
        <section class="root">
          <div class="a"><span id="d1"></span></div>
          <div class="b"><em id="d2"></em></div>
        </section>
      `;
      document.body.appendChild(container);
      try {
        const finderAll = new Finder(window);
        finderAll.setup('#step-desc > .root *', container);
        assert.deepEqual(
          [...finderAll.find('all')].map(el => el.id || el.className),
          ['a', 'd1', 'b', 'd2']
        );
        const finderFirst = new Finder(window);
        finderFirst.setup('#step-desc > .root *', container);
        assert.deepEqual(
          [...finderFirst.find('first')],
          [container.querySelector('.a')]
        );
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should expand adjacent sibling combinator (+) and skip when missing', () => {
      const container = document.createElement('div');
      container.id = 'step-adj';
      container.innerHTML = `
        <span class="prev"></span>
        <div id="adj1"></div>
        <div id="adj2"></div>
        <p class="tail"></p>
      `;
      document.body.appendChild(container);
      try {
        const finder = new Finder(window);
        finder.setup('#step-adj > .prev + *', container);
        assert.deepEqual(
          [...finder.find('all')],
          [container.querySelector('#adj1')]
        );
        assert.deepEqual(
          [...finder.find('first')],
          [container.querySelector('#adj1')]
        );

        const finderTail = new Finder(window);
        finderTail.setup('#step-adj > .tail + *', container);
        assert.deepEqual([...finderTail.find('all')], []);
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should expand general sibling combinator (~) for all and first targets', () => {
      const container = document.createElement('div');
      container.id = 'step-sib';
      container.innerHTML = `
        <span class="anchor"></span>
        <div id="s1"></div>
        <div id="s2"></div>
      `;
      document.body.appendChild(container);
      try {
        const finderAll = new Finder(window);
        finderAll.setup('#step-sib > .anchor ~ *', container);
        assert.deepEqual(
          [...finderAll.find('all')].map(el => el.id),
          ['s1', 's2']
        );
        const finderFirst = new Finder(window);
        finderFirst.setup('#step-sib > .anchor ~ *', container);
        assert.deepEqual(
          [...finderFirst.find('first')],
          [container.querySelector('#s1')]
        );
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should handle falsy combo in trailing universal entries', () => {
      const div = document.createElement('div');
      const p1 = document.createElement('p');
      const p2 = document.createElement('p');
      div.append(p1, p2);
      const finder = new Finder(window);
      finder.setup('div > *', div);
      assert.deepEqual([...finder.find('all')], [p1, p2]);
      assert.deepEqual([...finder.find('first')], [p1]);
    });

    it('should collect all direct child elements in document order', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *', node);
      const res = finder.find('all');
      assert.deepEqual(
        [...res].map(el => el.id),
        ['li1', 'li2', 'li3']
      );
    });

    it('should stop after the first child element when isFirst is true', () => {
      const node = document.getElementById('div2');
      const finder = new Finder(window);
      finder.setup('#div2 > ul > *', node);
      const res = finder.find('first');
      assert.deepEqual([...res], [document.getElementById('li1')]);
    });

    it('should return empty set when parent has no element children', () => {
      const node = document.getElementById('div0');
      const finder = new Finder(window);
      finder.setup('#div0 > *', node);
      assert.deepEqual([...finder.find('all')], []);
      assert.deepEqual([...finder.find('first')], []);
    });

    it('should ignore non-element nodes such as text and comments', () => {
      const container = document.createElement('div');
      container.id = 'children-text';
      container.innerHTML = `
        <section class="host">
          text before
          <!-- comment -->
          <span id="ch1"></span>
          middle text
          <em id="ch2"></em>
          text after
        </section>
      `;
      document.body.appendChild(container);
      try {
        const finder = new Finder(window);
        finder.setup('#children-text > .host > *', container);
        assert.deepEqual(
          [...finder.find('all')].map(el => el.id),
          ['ch1', 'ch2']
        );
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should collect direct children from disconnected root element', () => {
      const div = document.createElement('div');
      const p1 = document.createElement('p');
      const p2 = document.createElement('p');
      div.append(p1, p2);
      const finder = new Finder(window);
      finder.setup('div > *', div);
      assert.deepEqual([...finder.find('all')], [p1, p2]);
      assert.deepEqual([...finder.find('first')], [p1]);
    });

    it('should collect descendants in pre-order DFS order', () => {
      const container = document.createElement('div');
      container.id = 'desc-preorder';
      container.innerHTML = `
        <section class="root">
          <div id="d-a">
            <span id="d-a1"></span>
            <em id="d-a2"></em>
          </div>
          <div id="d-b">
            <p id="d-b1"></p>
          </div>
        </section>
      `;
      document.body.appendChild(container);
      try {
        const finder = new Finder(window);
        finder.setup('#desc-preorder > .root *', container);
        assert.deepEqual(
          [...finder.find('all')].map(el => el.id),
          ['d-a', 'd-a1', 'd-a2', 'd-b', 'd-b1']
        );
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should stop after the first descendant when isFirst is true', () => {
      const container = document.createElement('div');
      container.id = 'desc-first';
      container.innerHTML = `
        <section class="root">
          <div id="df-a"><span id="df-a1"></span></div>
          <div id="df-b"></div>
        </section>
      `;
      document.body.appendChild(container);
      try {
        const finder = new Finder(window);
        finder.setup('#desc-first > .root *', container);
        assert.deepEqual(
          [...finder.find('first')],
          [container.querySelector('#df-a')]
        );
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should return empty set when element has no descendants', () => {
      const node = document.getElementById('div0');
      const finder = new Finder(window);
      finder.setup('#div0 *', node);
      assert.deepEqual([...finder.find('all')], []);
      assert.deepEqual([...finder.find('first')], []);
    });

    it('should ignore non-element nodes inside nested descendants', () => {
      const container = document.createElement('div');
      container.id = 'desc-text';
      container.innerHTML = `
        <section class="root">
          <!-- comment -->
          <div id="dt-1">
            text
            <span id="dt-2"></span>
          </div>
        </section>
      `;
      document.body.appendChild(container);
      try {
        const finder = new Finder(window);
        finder.setup('#desc-text > .root *', container);
        assert.deepEqual(
          [...finder.find('all')].map(el => el.id),
          ['dt-1', 'dt-2']
        );
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should collect all following sibling elements in document order', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('#li1 ~ *', node);
      assert.deepEqual(
        [...finder.find('all')].map(el => el.id),
        ['li2', 'li3']
      );
    });

    it('should stop after the first following sibling when isFirst is true', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('#li1 ~ *', node);
      assert.deepEqual(
        [...finder.find('first')],
        [document.getElementById('li2')]
      );
    });

    it('should return empty set when no following sibling elements exist', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('#li3 ~ *', node);
      assert.deepEqual([...finder.find('all')], []);
      assert.deepEqual([...finder.find('first')], []);
    });

    it('should ignore non-element sibling nodes such as text and comments', () => {
      const container = document.createElement('div');
      container.id = 'sib-text';
      container.innerHTML = `
        <span id="sib-anchor"></span>
        text node
        <!-- comment -->
        <div id="sib-1"></div>
        middle text
        <p id="sib-2"></p>
      `;
      document.body.appendChild(container);
      try {
        const finder = new Finder(window);
        finder.setup('#sib-anchor ~ *', container);
        assert.deepEqual(
          [...finder.find('all')].map(el => el.id),
          ['sib-1', 'sib-2']
        );
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should union following siblings across multiple matched candidates', () => {
      const container = document.createElement('div');
      container.id = 'sib-multi';
      container.innerHTML = `
        <div class="mark" id="m1"></div>
        <span id="n1"></span>
        <div class="mark" id="m2"></div>
        <span id="n2"></span>
      `;
      document.body.appendChild(container);
      try {
        const finder = new Finder(window);
        finder.setup('.mark ~ *', container);
        assert.deepEqual(
          [...finder.find('all')].map(el => el.id),
          ['n1', 'm2', 'n2']
        );
      } finally {
        document.body.removeChild(container);
      }
    });

    it('should prepend disconnected root when matching non-pending branch', () => {
      const div = document.createElement('div');
      const p1 = document.createElement('p');
      const p2 = document.createElement('p');
      div.append(p1, p2);
      const finder = new Finder(window);
      finder.setup('div > *', div);
      assert.deepEqual([...finder.find('all')], [p1, p2], 'result');
    });

    it('should not prepend disconnected root when branch is pending', () => {
      const root = document.createElement('div');
      root.classList.add('div');
      const child = document.createElement('span');
      child.classList.add('div');
      root.appendChild(child);
      const finder = new Finder(window);
      finder.setup(':nth-child(n of .div)', root);
      assert.deepEqual([...finder.find('all')], [child], 'result');
    });

    it('should not include connected context node in final results', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('ul', node);
      assert.deepEqual([...finder.find('all')], [], 'result');
    });

    it('should collect outside candidates when universals are present', () => {
      const node = document.getElementById('div3');
      const finder = new Finder(window);
      finder.setup('#div2 + div > dl > *', node);
      assert.deepEqual(
        [...finder.find('all')].map(el => el.id),
        ['dt1', 'dd1', 'dt2', 'dd2', 'dt3', 'dd3'],
        'result'
      );
    });

    it('should preserve base nodes when universals are empty', () => {
      const node = document.getElementById('div4');
      const finder = new Finder(window);
      finder.setup('.foo', node);
      assert.deepEqual(
        [...finder.find('all')].map(el => el.id),
        ['div5', 'div6'],
        'result'
      );
    });

    it('should prepend disconnected root when all conditions are met', () => {
      const root = document.createElement('div');
      const p1 = document.createElement('p');
      const p2 = document.createElement('p');
      root.append(p1, p2);
      const finder = new Finder(window);
      finder.setup('div > *', root);
      assert.deepEqual([...finder.find('all')], [p1, p2], 'result');
    });

    it('should not prepend disconnected root when pending is true', () => {
      const root = document.createElement('div');
      const child = document.createElement('span');
      child.classList.add('div');
      root.appendChild(child);
      const finder = new Finder(window);
      finder.setup(':nth-child(n of .div)', root);
      assert.deepEqual([...finder.find('all')], [child], 'result');
    });

    it('should not prepend root when connected to document', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('ul > *', node);
      assert.deepEqual(
        [...finder.find('all')].map(el => el.id),
        ['li1', 'li2', 'li3'],
        'result'
      );
    });

    it('should not prepend disconnected root when matchLeaves is false', () => {
      const root = document.createElement('section');
      const p = document.createElement('p');
      root.appendChild(p);
      const finder = new Finder(window);
      finder.setup('div > *', root);
      assert.deepEqual([...finder.find('all')], [], 'result');
    });

    it('should not prepend disconnected root when node is not this.root', () => {
      const parent = document.createElement('div');
      const child = document.createElement('div');
      const leaf = document.createElement('span');
      child.appendChild(leaf);
      parent.appendChild(child);
      const finder = new Finder(window);
      finder.setup('div > *', child);
      assert.deepEqual([...finder.find('all')], [leaf], 'result');
    });

    it('should not duplicate root when already matched by branch', () => {
      const root = document.createElement('div');
      root.classList.add('box');
      const child = document.createElement('span');
      child.classList.add('box');
      root.appendChild(child);
      const finder = new Finder(window);
      finder.setup('.box, div > *', root);
      assert.deepEqual([...finder.find('all')], [child], 'result');
    });

    it('should not prepend when nodeType is not ELEMENT_NODE', () => {
      const frag = document.createDocumentFragment();
      const div = document.createElement('div');
      const p = document.createElement('p');
      div.appendChild(p);
      frag.appendChild(div);
      const finder = new Finder(window);
      finder.setup('div > *', frag);
      assert.deepEqual([...finder.find('all')], [p], 'result');
    });

    it('should prepend matching element node for DIR_PREV universal split', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('ul > *', node);
      assert.deepEqual(
        [...finder.find('all')].map(el => el.id),
        ['li1', 'li2', 'li3'],
        'result'
      );
    });

    it('should collect ancestor and preceding sibling candidates', () => {
      const node = document.getElementById('div3');
      const finder = new Finder(window);
      finder.setup('#div2 + div > dl > *', node);
      assert.deepEqual(
        [...finder.find('all')].map(el => el.id),
        ['dt1', 'dd1', 'dt2', 'dd2', 'dt3', 'dd3'],
        'result'
      );
    });

    it('should not duplicate node already matched in selector list', () => {
      const node = document.getElementById('ul1');
      const finder = new Finder(window);
      finder.setup('#ul1, ul > *', node);
      assert.deepEqual(
        [...finder.find('all')].map(el => el.id),
        ['li1', 'li2', 'li3'],
        'result'
      );
    });

    it('should return empty set when neither self nor outside matches', () => {
      const node = document.getElementById('div0');
      const finder = new Finder(window);
      finder.setup('ul > *', node);
      assert.deepEqual([...finder.find('all')], [], 'result');
    });

    it('should handle non-element context node without prepending root', () => {
      const frag = document.createDocumentFragment();
      const div = document.createElement('div');
      const p = document.createElement('p');
      div.appendChild(p);
      frag.appendChild(div);
      const finder = new Finder(window);
      finder.setup('div > *', frag);
      assert.deepEqual([...finder.find('all')], [p], 'result');
    });

    it('should not traverse ancestors when branch has no outside match', () => {
      const node = document.getElementById('div1');
      const finder = new Finder(window);
      finder.setup('section > *', node);
      assert.deepEqual([...finder.find('all')], [], 'result');
    });
  });
});
