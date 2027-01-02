/**
 * issues.test.js
 */

/* api */
import { strict as assert } from 'node:assert';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, it } from 'mocha';
import sinon from 'sinon';
import * as cssTree from 'css-tree';

/* test */
import { DOMSelector } from '../src/index.js';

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

      const matches = domSelector.matches.bind(domSelector);
      window.Element.prototype.matches = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return matches(selector, this);
      };

      const closest = domSelector.closest.bind(domSelector);
      window.Element.prototype.closest = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return closest(selector, this);
      };

      const querySelector = domSelector.querySelector.bind(domSelector);
      window.Document.prototype.querySelector = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return querySelector(selector, this);
      };
      window.DocumentFragment.prototype.querySelector = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return querySelector(selector, this);
      };
      window.Element.prototype.querySelector = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return querySelector(selector, this);
      };

      const querySelectorAll = domSelector.querySelectorAll.bind(domSelector);
      window.Document.prototype.querySelectorAll = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return querySelectorAll(selector, this);
      };
      window.DocumentFragment.prototype.querySelectorAll = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return querySelectorAll(selector, this);
      };
      window.Element.prototype.querySelectorAll = function (...args) {
        if (!args.length) {
          const msg = '1 argument required, but only 0 present.';
          throw new window.TypeError(msg);
        }
        const [selector] = args;
        return querySelectorAll(selector, this);
      };
    }
  });
  return dom;
};

describe('jsdom issues tagged with `selectors` label', () => {
  describe('#1163 - https://github.com/jsdom/jsdom/issues/1163', () => {
    const domStr = `<!DOCTYPE html>
    <html>
      <body>
        <div></div>
        <div title="" id="target"></div>
        <div title="foo"></div>
      </body>
    </html>`;
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node', () => {
      const node = document.getElementById('target');
      const res = document.querySelectorAll('div[title=""]');
      assert.deepEqual(res, [node], 'result');
    });

    it('should get matched node', () => {
      const node = document.getElementById('target');
      const res = document.querySelectorAll('div[title][title=""]');
      assert.deepEqual(res, [node], 'result');
    });
  });

  describe('#1750 - https://github.com/jsdom/jsdom/issues/1750', () => {
    const domStr = `<!DOCTYPE html>
    <html>
      <body>
        <svg xmlns="http://www.w3.org/2000/svg" width="150" height="100" viewBox="0 0 3 2" id="target">
          <rect width="1" height="2" x="0" fill="#008d46" />
          <rect width="1" height="2" x="1" fill="#ffffff" />
          <rect width="1" height="2" x="2" fill="#d2232c" />
        </svg>
      </body>
    </html>`;
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node', () => {
      const node = document.getElementById('target');
      const res = document.querySelector('svg:not(:root)');
      assert.deepEqual(res, node, 'result');
    });
  });

  describe('#1846 - https://github.com/jsdom/jsdom/issues/1846', () => {
    const domStr = '<!DOCTYPE html><html><body></body></html>';
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node', () => {
      const node = document.createElementNS('urn:ns', 'h');
      const res = node.matches('h');
      assert.strictEqual(res, true, 'result');
    });

    it('should get matched node', () => {
      const node = document.createElementNS('urn:ns', 'h');
      const res = node.matches('*|h');
      assert.strictEqual(res, true, 'result');
    });
  });

  describe('#2114 - https://github.com/jsdom/jsdom/issues/2114', () => {
    const domStr = `<!DOCTYPE html>
    <html>
      <body>
        <div class="test">
        </div>
        <svg class="test" id="target">
        </svg>
      </body>
    </html>`;
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node', () => {
      const node = document.getElementById('target');
      const res = document.querySelectorAll('svg.test');
      assert.deepEqual(res, [node], 'result');
    });
  });

  describe('#2247 - https://github.com/jsdom/jsdom/issues/2247', () => {
    const domStr = '<!DOCTYPE html><html><body></body></html>';
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node', () => {
      const node = document.createElementNS('', 'element');
      const res = node.matches('element');
      assert.strictEqual(res, true, 'result');
    });
  });

  describe('#2359 - https://github.com/jsdom/jsdom/issues/2359', () => {
    const domStr = `<!DOCTYPE html>
    <html>
      <body>
        <div id="d1">
          <p id="p1"><span id="s1">hello</span></p>
          <p id="p2">hey</p>
          <div id="d2">div</div>
        </div>
      </body>
    </html>`;
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node(s)', () => {
      const div = document.getElementById('d1');
      const p = document.getElementById('p1');
      assert.deepEqual(div.querySelector(':scope > p'), p, 'result');
      assert.deepEqual(div.querySelector(':scope > span'), null, 'result');
    });

    it('should get matched node(s)', () => {
      const div = document.getElementById('d1');
      const p = document.getElementById('p1');
      const p2 = document.getElementById('p2');
      assert.deepEqual(div.querySelectorAll(':scope > p'), [p, p2], 'result');
      assert.deepEqual(div.querySelectorAll(':scope > span'), [], 'result');
    });

    it('should get matched node', () => {
      const div = document.getElementById('d1');
      const p = document.getElementById('p1');
      assert.deepEqual(
        div.querySelector(':scope > p, :scope > div'),
        p,
        'result'
      );
    });

    it('should get matched node', () => {
      const div = document.getElementById('d1');
      const div2 = document.getElementById('d2');
      const p = document.getElementById('p1');
      const p2 = document.getElementById('p2');
      assert.deepEqual(
        div.querySelectorAll(':scope > p, :scope > div'),
        [p, p2, div2],
        'result'
      );
    });
  });

  describe('#2998 - https://github.com/jsdom/jsdom/issues/2998', () => {
    const domStr = `<!DOCTYPE html>
    <html>
      <body>
        <div id="refPoint">
          <div>
            <span id="target"></span>
          </div>
        </div>
      </body>
    </html>`;
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should not match', () => {
      const refPoint = document.getElementById('refPoint');
      const res = refPoint.querySelector(':scope > span');
      assert.deepEqual(res, null, 'result');
    });

    it('should get matched node', () => {
      const refPoint = document.getElementById('refPoint');
      const node = document.getElementById('target');
      const res = refPoint.querySelector(':scope span');
      assert.deepEqual(res, node, 'result');
    });
  });

  describe('#3055 - https://github.com/jsdom/jsdom/issues/3055', () => {
    const domStr = `<!DOCTYPE html>
    <html>
      <body>
        <div class="container" id="target">
          Focus here:
          <button id="item">focus me</button>
        </div>
      </body>
    </html>`;
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get result', () => {
      const node = document.getElementById('target');
      const item = document.getElementById('item');
      item.focus();
      const res = node.matches(':focus-within');
      assert.strictEqual(res, true, 'result');
    });

    it('should get matched node', () => {
      const node = document.getElementById('target');
      const item = document.getElementById('item');
      item.focus();
      const res = node.parentNode.querySelector(':focus-within');
      assert.deepEqual(res, node, 'result');
    });
  });

  describe('#3033 - https://github.com/jsdom/jsdom/issues/3033', () => {
    const cssOnlyEscapeSpaces = string =>
      // First escape backslashes, then escape spaces
      string.replace(/\\/g, '\\\\').replace(/ /g, '\\ ');
    let window;
    beforeEach(() => {
      const dom = jsdom('');
      window = dom.window;
    });
    afterEach(() => {
      window = null;
    });

    it('should get result', () => {
      const original = '               ';
      const escaped = cssOnlyEscapeSpaces(original + original);
      const doc = new window.DOMParser().parseFromString(
        `<div id="div" style="${original + original}">hello</div>`,
        'text/html'
      );
      const div = doc.getElementById('div');
      assert.deepEqual(doc.querySelector(`[style=${escaped}]`), div);
    });

    it('should get result', () => {
      const original = '               ';
      const escaped = cssOnlyEscapeSpaces(original + '\\');
      const doc = new window.DOMParser().parseFromString(
        `<div id="div" style="${original + '\\'}">hello</div>`,
        'text/html'
      );
      const div = doc.getElementById('div');
      assert.deepEqual(doc.querySelector(`[style=${escaped}]`), div);
    });
  });

  describe('#3067 - https://github.com/jsdom/jsdom/issues/3067', () => {
    const domStr = `<!DOCTYPE html>
    <html>
      <body>
        <ul id="refPoint">
          <li id="li1">Alpha</li>
          <li id="li2">
            Beta
            <ul>
              <li>Gamma</li>
              <li>Delta</li>
            </ul>
          </li>
        </ul>
      </body>
    </html>`;
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get result', () => {
      const refPoint = document.getElementById('refPoint');
      const li1 = document.getElementById('li1');
      const li2 = document.getElementById('li2');
      const res = refPoint.querySelectorAll(':scope > li');
      const li1content = li1.textContent.trim();
      const li2content = li2.textContent.trim();
      assert.deepEqual(res, [li1, li2], 'result');
      assert.strictEqual(li1content, 'Alpha', 'content');
      // NOTE: sample in #3067 seems invalid, should include Gamma, Delta
      assert.notEqual(li2content, 'Beta', 'content');
      assert.strictEqual(
        /^Beta\n\s+Gamma\n\s+Delta$/.test(li2content),
        true,
        'content'
      );
    });
  });

  describe('#3297 - https://github.com/jsdom/jsdom/issues/3297', () => {
    const domStr = `<!DOCTYPE html>
    <html>
      <body>
        <div id="container">
          <div id="container-inner-1"></div>
          <div id="container-inner-2">
            <p id="p">Foo</p>
            <button id="button">Bar</button>
          </div>
        </div>
      </body>
    </html>`;
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get result', () => {
      const container = document.getElementById('container');
      const res = container.querySelectorAll(':not(svg, svg *)');
      assert.deepEqual(
        res,
        [
          document.getElementById('container-inner-1'),
          document.getElementById('container-inner-2'),
          document.getElementById('p'),
          document.getElementById('button')
        ],
        'result'
      );
    });
  });

  describe('#3370 - https://github.com/jsdom/jsdom/issues/3370', () => {
    const domStr = `<!DOCTYPE html>
    <html>
      <body>
        <div class="case" id="target"></div>
      </body>
    </html>`;
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node', () => {
      const node = document.getElementById('target');
      const res = document.querySelector('div[class=CasE i]');
      assert.deepEqual(res, node, 'result');
    });

    it('should get matched node', () => {
      const node = document.getElementById('target');
      const res = document.querySelector('div[class=CasE I]');
      assert.deepEqual(res, node, 'result');
    });
  });

  describe('#3432 - https://github.com/jsdom/jsdom/issues/3432', () => {
    const domStr = `<!DOCTYPE html>
    <html>
      <body>
        <button>hi</button>
        <input type="submit" value="weee" id="target" />
      </body>
    </html>`;
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node', () => {
      const node = document.getElementById('target');
      const res = document.querySelector(':is(:is(input))');
      assert.deepEqual(res, node, 'result');
    });
  });

  describe('#3506 - https://github.com/jsdom/jsdom/issues/3506', () => {
    const domStr = `<!DOCTYPE html>
    <html>
      <body>
        <p id="target">
          <span>123</span>
        </p>
      </body>
    </html>`;
    let document;
    beforeEach(() => {
      const dom = jsdom(domStr);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node', () => {
      const node = document.getElementById('target');
      const res = document.querySelector('p:has(span)');
      assert.deepEqual(res, node, 'result');
    });
  });

  describe('#3544 - https://github.com/jsdom/jsdom/issues/3544', () => {
    let document;
    beforeEach(() => {
      const dom = jsdom();
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node(s)', () => {
      const body = document.body;
      const div = document.createElement('div');
      const ul = document.createElement('ul');
      const li = document.createElement('li');
      ul.appendChild(li);
      div.appendChild(ul);
      body.appendChild(div);
      const res1 = div.querySelectorAll('UL');
      const res2 = div.querySelectorAll('ul');
      const res3 = div.querySelectorAll('ul > li');
      const res4 = div.querySelectorAll('UL > LI');
      assert.deepEqual(res1, [ul], 'result1');
      assert.deepEqual(res2, [ul], 'result2');
      assert.deepEqual(res3, [li], 'result3');
      assert.deepEqual(res4, [li], 'result4');
    });

    it('should get matched node(s)', () => {
      const body = document.body;
      const div = document.createElement('div');
      const ul = document.createElement('ul');
      const li = document.createElement('li');
      ul.appendChild(li);
      div.appendChild(ul);
      body.appendChild(div);
      const res1 = ul.matches('UL');
      const res2 = ul.matches('ul');
      const res3 = li.matches('ul > li');
      const res4 = li.matches('UL > LI');
      assert.strictEqual(res1, true, 'result1');
      assert.strictEqual(res2, true, 'result2');
      assert.strictEqual(res3, true, 'result3');
      assert.strictEqual(res4, true, 'result4');
    });
  });

  describe('#3666 - https://github.com/jsdom/jsdom/issues/3666', () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Document</title>
        </head>
        <body>
          <p id="p">One</p>
          <span id="span">Two</span>
        </body>
      </html>
    `;
    let document;
    beforeEach(() => {
      const dom = jsdom(html);
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node', () => {
      const node = document.getElementById('p');
      const res = document.querySelector('p, span');
      assert.deepEqual(res, node, 'result');
    });

    it('should get matched node', () => {
      const node = document.getElementById('span');
      const res = document.querySelector('div, span');
      assert.deepEqual(res, node, 'result');
    });

    it('should get matched node', () => {
      const node = document.getElementById('span');
      const res = document.querySelector('span, div');
      assert.deepEqual(res, node, 'result');
    });
  });

  describe('#3686 - https://github.com/jsdom/jsdom/issues/3686', () => {
    let document;
    beforeEach(() => {
      const dom = jsdom('');
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should not throw', () => {
      assert.doesNotThrow(() => document.querySelector(':is([a],b):not(.c)'));
    });

    it('should not throw', () => {
      assert.doesNotThrow(() => document.querySelector(':is(a,[b]):not(.c)'));
    });

    it('should not throw', () => {
      assert.doesNotThrow(() => document.querySelector(':is(a,b):not(.c)'));
    });

    it('should not throw', () => {
      assert.doesNotThrow(() => document.querySelector(':is(a,b):not([c])'));
    });

    it('should not throw', () => {
      assert.doesNotThrow(() => document.querySelector(':is(a):not([b],.c)'));
    });

    it('should not throw', () => {
      assert.doesNotThrow(() => document.querySelector(':is(a,[b])'));
    });

    it('should not throw', () => {
      assert.doesNotThrow(() =>
        document.querySelector(':is(a,[b]):first-child')
      );
    });

    it('should not throw', () => {
      assert.doesNotThrow(() => document.querySelector(':is([b]):not(.c)'));
    });
  });

  describe('#3692 - https://github.com/jsdom/jsdom/issues/3692', () => {
    let document;
    beforeEach(() => {
      const dom = jsdom(
        '<div class="sm:block"><span id="target"></span></div>'
      );
      document = dom.window.document;
    });
    afterEach(() => {
      document = null;
    });

    it('should get matched node', () => {
      const div = document.querySelector('div');
      const span = document.getElementById('target');
      const res = div.querySelector(':scope > span');
      assert.deepEqual(res, span, 'result');
    });

    it('should get matched node(s)', () => {
      const div = document.querySelector('div');
      const span = document.getElementById('target');
      const res = div.querySelectorAll(':scope > span');
      assert.deepEqual(res, [span], 'result');
    });
  });

  describe('https://github.com/jsdom/jsdom/issues/3941', () => {
    let window, document;
    beforeEach(() => {
      const dom = jsdom(`<!DOCTYPE html>
        <html lang="en">
          <head>
          </head>
          <body>
            <div id="shadow-root" style="visibility:visible;"></div>
          </body>
        </html>
      `);
      window = dom.window;
      document = dom.window.document;
    });
    afterEach(() => {
      window.close();
      window = null;
      document = null;
    });

    it('should get matched node', () => {
      const shadowRoot = document
        .querySelector('#shadow-root')
        .attachShadow({ mode: 'open' });
      shadowRoot.innerHTML = `<div class="container">
            <span class="shadow-element-with-inline-style" style="visibility:inherit;"></span>
        </div>`;
      const innerEl = document
        .querySelector('#shadow-root')
        .shadowRoot.querySelector('.shadow-element-with-inline-style');
      assert.strictEqual(
        window.getComputedStyle(innerEl).visibility,
        'visible',
        'initial result'
      );
      shadowRoot.innerHTML = `<div class="container" style="visibility:hidden;">
            <span class="shadow-element-with-inline-style" style="visibility:inherit;"></span>
        </div>`;
      const innerEl2 = document
        .querySelector('#shadow-root')
        .shadowRoot.querySelector('.shadow-element-with-inline-style');
      assert.strictEqual(
        window.getComputedStyle(innerEl2).visibility,
        'hidden',
        'result'
      );
    });
  });

  describe('#4149 - https://github.com/jsdom/jsdom/issues/4149', () => {
    let window, document;
    beforeEach(() => {
      const dom = jsdom(`<!DOCTYPE html>
      <html>
        <head>
          <style>
            .outer {
              background-color: black;
              height: 200px;
              width: 200px;
            }
            .inner {
              background-color: white;
              height: 100px;
              width: 100px;
            }
            .outer:hover {
              background-color: white;
            }
            .outer:hover .inner {
              background-color: black;
            }
          </style>
        </head>
        <body>
          <div class="outer">
            <div class="inner" data-testid="inner-element"></div>
          </div>
        </body>
      </html>
      `);
      window = dom.window;
      document = dom.window.document;
    });
    afterEach(() => {
      window.close();
      window = null;
      document = null;
    });

    // TODO: Enable after jsdom updates dom-selector
    it.skip('should not throw and get result', () => {
      window.dispatchEvent(
        new window.MouseEvent('mousedown', {
          bubbles: true,
          cancelable: true,
          clientX: 150,
          clientY: 150
        })
      );
      const innerElement = document.querySelector(
        '[data-testid="inner-element"]'
      );
      assert.doesNotThrow(() => {
        // eslint-disable-next-line
        window.getComputedStyle(innerElement)['background-color']
        // jsdom does not have a layout, so the following assertion will fail.
        /*
        assert.strictEqual(
          window.getComputedStyle(innerElement)['background-color'],
          'rgb(0, 0, 0)'
        );
        */
      });
    });
  });

  describe('#4227 - https://github.com/jsdom/jsdom/issues/4227', () => {
    const html = `
    <div id="test-container">
      <div class="root" id="root">
        <table>
          <tbody>
            <tr id="row"></tr>
          </tbody>
        </table>
      </div>
    </div>
    `;
    let window, document;
    beforeEach(() => {
      const dom = jsdom(html);
      window = dom.window;
      document = window.document;
    });
    afterEach(() => {
      window.close();
      document = null;
      window = null;
    });

    it('should get matched node', () => {
      const node = document.getElementById('row');
      const res = document.querySelectorAll('.root table tbody tr');
      assert.deepEqual([...res], [node], 'result');
    });

    it('should get matched node', () => {
      const node = document.getElementById('row');
      const root = document.getElementById('root');
      const res = root.querySelectorAll('table tbody tr');
      assert.deepEqual([...res], [node], 'result');
    });

    it('should get matched node', () => {
      const node = document.getElementById('row');
      const root = document.getElementById('root');
      const res = root.querySelectorAll('.root table tbody tr');
      assert.deepEqual([...res], [node], 'result');
    });
  });

  /* xml related issues */
  describe('#2159 - https://github.com/jsdom/jsdom/issues/2159', () => {
    let window;
    beforeEach(() => {
      const dom = jsdom('');
      window = dom.window;
    });
    afterEach(() => {
      window.close();
      window = null;
    });

    it('should get matched node', () => {
      const domStr = `<?xml version="1.0"?>
      <cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" id="target">
        <dc:title></dc:title>
      </cp:coreProperties>`;
      const doc = new window.DOMParser().parseFromString(
        domStr,
        'application/xml'
      );
      const node = doc.getElementById('target');
      const res = doc.querySelector('coreProperties');
      assert.deepEqual(res, node, 'result');
    });

    it('should get matched node', () => {
      const domStr = `<?xml version="1.0"?>
      <cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" id="target">
        <dc:title></dc:title>
      </cp:coreProperties>`;
      const doc = new window.DOMParser().parseFromString(
        domStr,
        'application/xml'
      );
      const node = doc.getElementById('target');
      const res = doc.querySelector('*|coreProperties');
      assert.deepEqual(res, node, 'result');
      assert.strictEqual(node.matches('*|coreProperties'), true, 'match');
    });
  });

  describe('#2544 - https://github.com/jsdom/jsdom/issues/2544', () => {
    let window;
    beforeEach(() => {
      const dom = jsdom('');
      window = dom.window;
    });
    afterEach(() => {
      window.close();
      window = null;
    });

    it('should get matched node', () => {
      const domStr = `<?xml version="1.0" encoding="UTF-8"?>
      <!DOCTYPE mlt SYSTEM "https://raw.githubusercontent.com/mltframework/mlt/master/src/modules/xml/mlt-xml.dtd">
      <mlt>
        <producer id="producerqduAlody2X0FCLy2exeOG">
          <property name="resource">/mnt/c/xampp/htdocs/videoeditor/WORKER/1234/qduAlody2X0FCLy2exeOG.JPG</property>
          <property name="musecut:mime_type">image/jpeg</property>
        </producer>
        <playlist id="playlist0">
          <entry producer="producerqduAlody2X0FCLy2exeOG" in="0" out="99"/>
        </playlist>
        <tractor id="tractor0">
          <multitrack>
            <track producer="playlist0"/>
          </multitrack>
          <filter mlt_service="greyscale" track="0" id="target"/>
          <filter mlt_service="grayscale" track="0"/>
        </tractor>
        <playlist id="videotrack0">
          <entry producer="tractor0"/>
          <entry producer="producerqduAlody2X0FCLy2exeOG" in="0" out="99"/>
        </playlist>
        <tractor id="main">
          <multitrack>
            <track producer="videotrack0"/>
          </multitrack>
        </tractor>
      </mlt>`;
      const doc = new window.DOMParser().parseFromString(
        domStr,
        'application/xml'
      );
      const node = doc.getElementById('target');
      const res = doc.querySelector(
        'mlt>tractor[id="tractor0"]>filter[mlt_service="greyscale"][track="0"]'
      );
      assert.deepEqual(res, node, 'result');
    });
  });

  describe('#3015 - https://github.com/jsdom/jsdom/issues/3015', () => {
    let window;
    beforeEach(() => {
      const dom = jsdom('');
      window = dom.window;
    });
    afterEach(() => {
      window.close();
      window = null;
    });

    it('should get matched node', () => {
      const domStr = `<data>
        <_g>
          <b id="target">hey</b>
        </_g>
      </data>`;
      const doc = new window.DOMParser().parseFromString(domStr, 'text/xml');
      const node = doc.getElementById('target');
      const res = doc.querySelector('data > _g > b');
      assert.deepEqual(res, node, 'result');
      assert.strictEqual(res.textContent, 'hey', 'content');
    });
  });

  describe('#3321 - https://github.com/jsdom/jsdom/issues/3321', () => {
    let window;
    beforeEach(() => {
      const dom = jsdom('');
      window = dom.window;
    });
    afterEach(() => {
      window.close();
      window = null;
    });

    it('should get matched node', () => {
      const domStr = '<a id="9a"><b id="target"/></a>';
      const doc = new window.DOMParser().parseFromString(
        domStr,
        'application/xml'
      );
      const node = doc.getElementById('target');
      const res = doc.documentElement.querySelector(':scope > b');
      assert.deepEqual(res, node, 'result');
    });
  });

  describe('#3416 - https://github.com/jsdom/jsdom/issues/3416', () => {
    let window;
    beforeEach(() => {
      const dom = jsdom('');
      window = dom.window;
    });
    afterEach(() => {
      window.close();
      window = null;
    });

    it('should get result', () => {
      const domStr = '<Foo><bar>baz</bar></Foo>';
      const doc = new window.DOMParser().parseFromString(
        domStr,
        'application/xml'
      );
      assert.deepEqual(doc.querySelector('Foo'), doc.documentElement, 'Foo');
      assert.deepEqual(doc.querySelector('foo'), null, 'foo');
      assert.deepEqual(
        doc.querySelector('bar'),
        doc.documentElement.firstChild,
        'bar'
      );
      assert.deepEqual(
        doc.querySelector('Foo bar'),
        doc.documentElement.firstChild,
        'Foo bar'
      );
    });
  });

  describe('#3427 - https://github.com/jsdom/jsdom/issues/3427', () => {
    let window;
    beforeEach(() => {
      const dom = jsdom('');
      window = dom.window;
    });
    afterEach(() => {
      window.close();
      window = null;
    });

    it('should get matched node', () => {
      const domStr = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <a xmlns:ns="http://schemas.openxmlformats.org/drawingml/2006/main" id="a">
        <ns:b id="nsb">
          <ns:c id="nsc"></ns:c>
        </ns:b>
        <b id="b">
          <c id="c"></c>
        </b>
      </a>`;
      const doc = new window.DOMParser().parseFromString(
        domStr,
        'application/xml'
      );
      const a = doc.getElementById('a');
      const b = doc.getElementById('b');
      const c = doc.getElementById('c');
      const nsb = doc.getElementById('nsb');
      const nsc = doc.getElementById('nsc');
      // NOTE: namespace should be separated with `|`
      assert.deepEqual(doc.querySelector('ns\\:b'), null, 'result');
      assert.throws(
        () => a.querySelector('ns|b'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, 'SyntaxError', 'name');
          assert.strictEqual(e.message, 'Invalid selector ns|b');
          return true;
        }
      );
      assert.throws(
        () => a.querySelector('ns|b ns|c'),
        e => {
          assert.strictEqual(
            e instanceof window.DOMException,
            true,
            'instance'
          );
          assert.strictEqual(e.name, 'SyntaxError', 'name');
          assert.strictEqual(e.message, 'Invalid selector ns|c');
          return true;
        }
      );
      assert.deepEqual([...doc.querySelectorAll('b')], [nsb, b], 'result');
      assert.deepEqual([...doc.querySelectorAll('c')], [nsc, c], 'result');
    });
  });

  describe('#3428 - https://github.com/jsdom/jsdom/issues/3428', () => {
    let window;
    beforeEach(() => {
      const dom = jsdom('');
      window = dom.window;
    });
    afterEach(() => {
      window.close();
      window = null;
    });

    it('should get matched node', () => {
      const domStr = `<root>
        <aB>
          <c id="c"></c>
        </aB>
        <cd>
          <e id="e"></e>
        </cd>
      </root>`;
      const doc = new window.DOMParser().parseFromString(
        domStr,
        'application/xml'
      );
      assert.deepEqual(doc.querySelector('ab'), null, 'lowercased');
      assert.deepEqual(
        doc.querySelector('aB *'),
        doc.getElementById('c'),
        'aB *'
      );
      assert.deepEqual(
        doc.querySelector('cd *'),
        doc.getElementById('e'),
        'cd *'
      );
    });

    it('should get matched node', () => {
      const domStr = `<elem>
        <Test id="target">
          content
          <my-tag id="tag">abc</my-tag>
        </Test>
      </elem>`;
      const doc = new window.DOMParser().parseFromString(domStr, 'text/xml');
      assert.deepEqual(doc.querySelector('test'), null, 'lowercased');
      assert.deepEqual(
        doc.querySelector('Test'),
        doc.getElementById('target'),
        'target'
      );
      assert.deepEqual(
        doc.querySelector('my-tag'),
        doc.getElementById('tag'),
        'tag'
      );
      assert.deepEqual(
        doc.querySelector('Test > my-tag'),
        doc.getElementById('tag'),
        'tag'
      );
      assert.deepEqual(doc.querySelector('test > my-tag'), null, 'tag');
    });
  });
});

describe('domSelector regression tests', () => {
  describe('#190 - https://github.com/asamuzaK/domSelector/issues/190', () => {
    const html = `
      <div class="card">
        <div class="child_class">
          <a href="#">link11</a>
          <a href="#">link21</a>
        </div>
      </div>
      <div class="card">
        <div class="child_class">
          <a href="#">link12</a>
          <a href="#">link22</a>
        </div>
      </div>
      <div class="card">
        <div class="child_class">
          <a href="#">link13</a>
          <a href="#">link23</a>
        </div>
      </div>
      <div class="card">
        <div class="child_class">
          <a href="#">link14</a>
          <a href="#">link24</a>
        </div>
      </div>
    `;
    let window, document;
    beforeEach(() => {
      const dom = jsdom(html);
      window = dom.window;
      document = window.document;
    });
    afterEach(() => {
      window.close();
      window = null;
      document = null;
    });

    it('should match last anchor', () => {
      const containerSelector = '.card';
      const subElementSelector = '.child_class > a:last-of-type';
      const selectedContainers = document.querySelectorAll(containerSelector);
      assert.strictEqual(selectedContainers.length, 4, 'containers length');
      for (const container of selectedContainers) {
        const selectedLinks = container.querySelectorAll(subElementSelector);
        assert.strictEqual(selectedLinks.length, 1, 'links length');
        const [selectedLink] = [...selectedLinks];
        assert.deepEqual(
          selectedLink,
          selectedLink.parentNode.lastElementChild,
          'link'
        );
      }
    });
  });

  describe('#193 - https://github.com/asamuzaK/domSelector/issues/193', () => {
    const html = `
      <div id="document">
        <p id="first">First</p>
        <p id="second">Second</p>
      </div>
    `;
    let window, document;
    beforeEach(() => {
      const dom = jsdom(html);
      window = dom.window;
      document = window.document;
    });
    afterEach(() => {
      window.close();
      window = null;
      document = null;
    });

    it('should return nodes in document order', () => {
      const node = document.getElementById('document');
      const res = node.querySelectorAll('#second, :scope > .foo, #first');
      assert.deepEqual(
        res.map(n => n.id),
        ['first', 'second'],
        'result'
      );
    });
  });

  describe('#198 - https://github.com/asamuzaK/domSelector/issues/198', () => {
    const html = `
      <table><tr><td></td></tr></table>
      <table id="target_table"><tr><td id="target" class="target_td"></td></tr></table>
    `;
    let window, document;
    beforeEach(() => {
      const dom = jsdom(html);
      window = dom.window;
      document = window.document;
    });
    afterEach(() => {
      window.close();
      window = null;
      document = null;
    });

    it('should get matched node', () => {
      const target = document.getElementById('target');
      const tableSelector = 'table#target_table';
      const subSelector = 'tbody tr td';
      const workOutlineTableEl = document.body.querySelector(tableSelector);
      const seriesLinkEl = workOutlineTableEl.querySelector(subSelector);
      assert.deepEqual(seriesLinkEl, target);
    });

    it('should get matched node', () => {
      const target = document.getElementById('target');
      const tableSelector = 'table#target_table';
      const subSelector = 'tbody tr td';
      const seriesLinkElDirect = document.body.querySelector(
        `${tableSelector} > ${subSelector}`
      );
      assert.deepEqual(seriesLinkElDirect, target);
    });

    it('should get matched node', () => {
      const target = document.getElementById('target');
      const tableSelector = 'table#target_table';
      const subSelector = 'tbody tr .target_td';
      const workOutlineTableEl = document.body.querySelector(tableSelector);
      const seriesLinkEl = workOutlineTableEl.querySelector(subSelector);
      assert.deepEqual(seriesLinkEl, target);
    });

    it('should get matched node', () => {
      const target = document.getElementById('target');
      const tableSelector = 'table#target_table';
      const subSelector = 'tbody tr .target_td';
      const seriesLinkElDirect = document.body.querySelector(
        `${tableSelector} > ${subSelector}`
      );
      assert.deepEqual(seriesLinkElDirect, target);
    });
  });

  describe('#208 - https://github.com/asamuzaK/domSelector/issues/208', () => {
    const html = `
      <html xmlns="http://www.w3.org/1999/xhtml"><body><p>test</p></body></html>
    `;
    let window, document;
    beforeEach(() => {
      const dom = jsdom(html, { contentType: 'application/xhtml+xml' });
      window = dom.window;
      document = window.document;
    });
    afterEach(() => {
      window.close();
      window = null;
      document = null;
    });

    it('should get result', () => {
      const domSelector = new DOMSelector(window);
      const p = document.querySelector('p');
      assert.deepEqual(
        domSelector.check('p', p),
        {
          ast: cssTree.parse('p', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: null
        },
        'Valid selector: AST set correctly'
      );

      assert.deepEqual(
        domSelector.check('', p),
        {
          ast: null,
          error: new DOMException('Invalid selector ', 'SyntaxError'),
          match: false,
          pseudoElement: null
        },
        'Invalid selector: AST is null'
      );

      assert.deepEqual(
        domSelector.check('p', p),
        {
          ast: cssTree.parse('p', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: null
        },
        'Same valid selector: AST set correctly'
      );
    });
  });

  describe('#221 - https://github.com/asamuzaK/domSelector/issues/221', () => {
    const html = `
      <html><body><a href="http://example.com" class="foo">link</a></body></html>
    `;
    let window, document;
    beforeEach(() => {
      const dom = jsdom(html, { url: 'http://localhost' });
      window = dom.window;
      document = window.document;
    });
    afterEach(() => {
      window.close();
      window = null;
      document = null;
    });

    it('should get result', () => {
      const ds = new DOMSelector(window, document);
      const link = document.querySelector('a');
      ds.check(':link, :visited', link);
      ds.check('.foo:focus-visible', link);
      const result = ds.check('.foo:focus-visible', link);
      assert.deepEqual(
        result,
        {
          ast: cssTree.parse('.foo:focus-visible', {
            context: 'selectorList'
          }),
          error: null,
          match: false,
          pseudoElement: null
        },
        'AST set correctly for result'
      );
      const result2 = ds.check(':link, :visited', link);
      assert.deepEqual(
        result2,
        {
          ast: cssTree.parse(':link, :visited', {
            context: 'selectorList'
          }),
          error: null,
          match: true,
          pseudoElement: null
        },
        'AST set correctly for result2'
      );
    });
  });

  // https://github.com/asamuzaK/domSelector/pull/229
  describe('attribute selector with hex-escaped backslash in value', () => {
    let window;
    beforeEach(() => {
      const dom = jsdom('');
      window = dom.window;
    });
    afterEach(() => {
      window = null;
    });

    it('should match string value containing backslash via hex escape', () => {
      const doc = new window.DOMParser().parseFromString(
        '<div data-k="a\\b">content</div>',
        'text/html'
      );
      const div = doc.querySelector('div');
      // \5c is the CSS hex escape for backslash (U+005C)
      const res = doc.querySelector('[data-k="a\\5c b"]');
      assert.deepEqual(
        res,
        div,
        'hex escape \\5c should match literal backslash'
      );
    });

    it('should match ident value containing backslash via hex escape', () => {
      const doc = new window.DOMParser().parseFromString(
        '<div data-k="ab">content</div>',
        'text/html'
      );
      const div = doc.querySelector('div');
      // \61 is hex for 'a', \62 is hex for 'b'
      const res = doc.querySelector('[data-k=\\61 \\62]');
      assert.deepEqual(res, div, 'hex escapes in ident value should match');
    });

    it('should match string value with escaped backslash (double backslash)', () => {
      const doc = new window.DOMParser().parseFromString(
        '<div data-k="a\\b">content</div>',
        'text/html'
      );
      const div = doc.querySelector('div');
      // In CSS, \\ is an escaped backslash
      const res = doc.querySelector('[data-k="a\\\\b"]');
      assert.deepEqual(
        res,
        div,
        'escaped backslash should match literal backslash'
      );
    });
  });

  describe('#266 - https://github.com/asamuzaK/domSelector/issues/266', () => {
    const html = `<html>
    <body>
      <div id="document">
        <p id="first" class="odd">First</p>
        <p id="second">Second</p>
        <p id="third" class="odd">Third</p>
      </div>
    </body>
  </html>`;
    let window, document;
    beforeEach(() => {
      const dom = jsdom(html);
      window = dom.window;
      document = window.document;
    });
    afterEach(() => {
      window.close();
      window = null;
      document = null;
    });

    it('should return nodes in document order', () => {
      const ctx = document.querySelector('#document');
      const domSelector = new DOMSelector(window, document);
      const res = domSelector.querySelectorAll('#second, #first', ctx);
      assert.deepEqual(
        res,
        [document.getElementById('first'), document.getElementById('second')],
        'result'
      );
    });

    it('should return sorted nodes in document order', () => {
      const ctx = document.querySelector('#document');
      const domSelector = new DOMSelector(window, document);
      const res = domSelector.querySelectorAll('.odd, #second', ctx);
      assert.deepEqual(
        res,
        [
          document.getElementById('first'),
          document.getElementById('second'),
          document.getElementById('third')
        ],
        'result'
      );
    });
  });

  describe('#269 - https://github.com/asamuzaK/domSelector/issues/269', () => {
    const html = `<div>
    <svg xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="clipPath-test-id">
          <rect id="rect-1" width="100" height="100"></rect>
          <rect id="rect-2" width="100" height="100"></rect>
        </clipPath>
      </defs>
    </svg>
  </div>`;
    let window, document;
    beforeEach(() => {
      const dom = jsdom(html);
      window = dom.window;
      document = window.document;
    });
    afterEach(() => {
      window.close();
      window = null;
      document = null;
    });

    it('should return array with nodes', () => {
      const domSelector = new DOMSelector(window, document);
      const res = domSelector.querySelectorAll('clipPath rect', document);
      assert.deepEqual(
        res,
        [document.getElementById('rect-1'), document.getElementById('rect-2')],
        'result'
      );
    });
  });

  describe('#280 - https://github.com/asamuzaK/domSelector/issues/280', () => {
    it('should get array with node local name', () => {
      const { document } = jsdom('<input>').window;
      const res = document
        .querySelectorAll(':optional')
        .map(element => element.localName);
      assert.deepEqual(res, ['input']);
    });

    it('should get array with node IDs', () => {
      const { document } = jsdom(`
        <input type=radio checked>
        <input id=radio1 type=radio name=group>
        <input id=radio2 type=radio name=group>
      `).window;
      const res = document
        .querySelectorAll(':indeterminate')
        .map(element => element.id);
      assert.deepEqual(res, ['radio1', 'radio2']);
    });

    it('should get node ID', () => {
      const { document } = jsdom(`
        <div dir=rtl>
          <div></div>
          <div id=expected dir=ltr></div>
        </div>
        <div id=actual dir=ltr></div>
      `).window;
      const res = document.querySelector(':dir(ltr) :dir(rtl) + :dir(ltr)').id;
      assert.strictEqual(res, 'expected');
    });

    it('should not match', () => {
      const { document } = jsdom().window;
      const fragment = document.createDocumentFragment();
      const div = document.createElement('div');
      fragment.append(div);
      // Populate/reuse the selector cache against a different tree.
      document.documentElement.matches(':nth-child(2)');
      document.querySelectorAll(':nth-child(2)');
      assert.strictEqual(div.matches(':nth-child(2)'), false);
    });
  });

  describe('#283 - https://github.com/asamuzaK/domSelector/issues/283', () => {
    it('should not fire event when querying valid input', () => {
      const { document } = jsdom(
        '<input id="input" type="number" min="0">'
      ).window;
      const stubEvent = sinon.stub();
      const input = document.getElementById('input');
      input.addEventListener('invalid', stubEvent);
      input.value = '1';
      assert.strictEqual(
        input.validity.valid,
        true,
        'sanity: validity is true'
      );
      assert.strictEqual(stubEvent.callCount, 0, 'sanity: event is not called');
      const res = document.querySelectorAll('input:valid');
      assert.deepEqual(res, [input], 'has matching node');
      assert.strictEqual(stubEvent.callCount, 0, 'event is not called');
    });

    it('should not fire event when querying invalid input', () => {
      const { document } = jsdom(
        '<input id="input" type="number" min="0">'
      ).window;
      const stubEvent = sinon.stub();
      const input = document.getElementById('input');
      input.addEventListener('invalid', stubEvent);
      input.value = '-1';
      assert.strictEqual(
        input.validity.valid,
        false,
        'sanity: validity is false'
      );
      assert.strictEqual(stubEvent.callCount, 0, 'sanity: event is not called');
      const res = document.querySelectorAll('input:invalid');
      assert.deepEqual(res, [input], 'has matching node');
      assert.strictEqual(stubEvent.callCount, 0, 'event is not called');
    });

    it('should not fire event when querying valid form', () => {
      const { document } = jsdom(`
        <form id="form">
          <input id="input" type="number" min="0">
        </form>
      `).window;
      const stubEvent = sinon.stub();
      const form = document.getElementById('form');
      const input = document.getElementById('input');
      input.addEventListener('invalid', stubEvent);
      input.value = '1';
      assert.strictEqual(
        input.validity.valid,
        true,
        'sanity: validity is true'
      );
      assert.strictEqual(stubEvent.callCount, 0, 'sanity: event is not called');
      const res = document.querySelectorAll('form:valid');
      assert.deepEqual(res, [form], 'has matching node');
      assert.strictEqual(stubEvent.callCount, 0, 'event is not called');
    });

    it('should not fire event when querying invalid form', () => {
      const { document } = jsdom(`
        <form id="form">
          <input id="input" type="number" min="0">
        </form>
      `).window;
      const stubEvent = sinon.stub();
      const form = document.getElementById('form');
      const input = document.getElementById('input');
      input.addEventListener('invalid', stubEvent);
      input.value = '-1';
      assert.strictEqual(
        input.validity.valid,
        false,
        'sanity: validity is false'
      );
      assert.strictEqual(stubEvent.callCount, 0, 'sanity: event is not called');
      const res = document.querySelectorAll('form:invalid');
      assert.deepEqual(res, [form], 'has matching node');
      assert.strictEqual(stubEvent.callCount, 0, 'event is not called');
    });
  });

  describe('#292 - https://github.com/asamuzaK/domSelector/issues/292', () => {
    it('should return a non-null value', () => {
      const { window } = jsdom();
      const html = '<html><div id="test1"><div id="test2"></div></div></html>';
      const doc = new window.DOMParser().parseFromString(html, 'text/html');
      const root = doc.documentElement;
      const test1 = root.querySelector('#test1');
      const test1Clone = test1.cloneNode(true);
      assert.deepEqual(
        test1Clone.querySelector('#test2'),
        test1Clone.querySelector('[id=test2]')
      );
      assert.deepEqual(
        test1Clone.querySelector('#test2'),
        test1Clone.querySelectorAll('#test2')[0]
      );
      root.appendChild(test1Clone);
      assert.deepEqual(
        test1Clone.querySelector('#test2'),
        test1Clone.querySelector('[id=test2]'),
        'ID selector and attribute selector points to the same node'
      );
    });
  });

  describe('#295 - https://github.com/asamuzaK/domSelector/issues/295', () => {
    it('should match node', () => {
      const { document } = jsdom('<i data-x="a&b"></i>').window;
      const node = document.querySelector('i');
      assert.strictEqual(node.getAttribute('data-x'), 'a&b', 'attribute');
      assert.strictEqual(node.matches('[data-x="a&b"]'), true, 'matches');
      assert.deepEqual(
        document.querySelector('[data-x="a&b"]'),
        node,
        'querySelector'
      );
    });

    it('should match node', () => {
      const { document } = jsdom('<i data-x="foo?x=1&y=2"></i>').window;
      const node = document.querySelector('i');
      assert.strictEqual(
        node.getAttribute('data-x'),
        'foo?x=1&y=2',
        'attribute'
      );
      assert.strictEqual(
        node.matches('[data-x="foo?x=1&y=2"]'),
        true,
        'matches'
      );
      assert.deepEqual(
        document.querySelector('[data-x="foo?x=1&y=2"]'),
        node,
        'querySelector'
      );
    });

    it('should match node', () => {
      const { document } = jsdom('<i data-x="a/b?c"></i>').window;
      const node = document.querySelector('i');
      assert.strictEqual(node.getAttribute('data-x'), 'a/b?c', 'attribute');
      assert.strictEqual(node.matches('[data-x="a/b?c"]'), true, 'matches');
      assert.deepEqual(
        document.querySelector('[data-x="a/b?c"]'),
        node,
        'querySelector'
      );
    });

    it('should match node', () => {
      const { document } = jsdom('<i data-x="/&"></i>').window;
      const node = document.querySelector('i');
      assert.strictEqual(node.getAttribute('data-x'), '/&', 'attribute');
      assert.strictEqual(node.matches('[data-x="/&"]'), true, 'matches');
      assert.deepEqual(
        document.querySelector('[data-x="/&"]'),
        node,
        'querySelector'
      );
    });
  });

  describe('#299 - https://github.com/asamuzaK/domSelector/issues/299', () => {
    const html = `<!doctype html><html lang="en"><body>
      <div id="upper" data-state="ACTIVE" title="Hello World"></div>
      <div id="lower" data-state="active" title="hello world"></div>
      <input id="input1" type="TEXT">
      <input id="input2" type="text">
    </body></html>`;

    it('should match both cases with matches()', () => {
      const { document } = jsdom(html).window;
      const target = document.documentElement;
      assert.strictEqual(
        target.matches('[lang="EN"]'),
        true,
        'upper cased value'
      );
      assert.strictEqual(
        target.matches('[lang="en"]'),
        true,
        'lower cased value'
      );
    });

    it('should match both cases with matches()', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('input1');
      assert.strictEqual(
        target.matches('[type="TEXT"]'),
        true,
        'upper cased value'
      );
      assert.strictEqual(
        target.matches('[type="text"]'),
        true,
        'lower cased value'
      );
    });

    it('should match upper case with matches()', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('input1');
      assert.strictEqual(
        target.matches('[type="TEXT" s]'),
        true,
        'upper cased value'
      );
      assert.strictEqual(
        target.matches('[type="text" s]'),
        false,
        'lower cased value'
      );
    });

    it('should match both cases with matches()', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('input2');
      assert.strictEqual(
        target.matches('[type="TEXT"]'),
        true,
        'upper cased value'
      );
      assert.strictEqual(
        target.matches('[type="text"]'),
        true,
        'lower cased value'
      );
    });

    it('should match exactly with matches()', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('input1');
      assert.strictEqual(
        target.matches('[id="INPUT1"]'),
        false,
        'upper cased value'
      );
      assert.strictEqual(
        target.matches('[id="input1"]'),
        true,
        'lower cased value'
      );
    });

    it('should only match upper case with matches()', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('upper');
      assert.strictEqual(
        target.matches('[data-state="ACTIVE"]'),
        true,
        'upper cased value'
      );
      assert.strictEqual(
        target.matches('[data-state="active"]'),
        false,
        'lower cased value'
      );
    });

    it('should only match upper case with matches()', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('upper');
      assert.strictEqual(
        target.matches('[title^="Hello"]'),
        true,
        'upper cased value'
      );
      assert.strictEqual(
        target.matches('[title^="hello"]'),
        false,
        'lower cased value'
      );
    });

    it('should only match lower case with matches()', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('lower');
      assert.strictEqual(
        target.matches('[data-state="ACTIVE"]'),
        false,
        'upper cased value'
      );
      assert.strictEqual(
        target.matches('[data-state="active"]'),
        true,
        'lower cased value'
      );
    });

    it('should only match lower case with matches()', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('lower');
      assert.strictEqual(
        target.matches('[title^="Hello"]'),
        false,
        'upper cased value'
      );
      assert.strictEqual(
        target.matches('[title^="hello"]'),
        true,
        'lower cased value'
      );
    });

    it('should match both cases with querySelectorAll()', () => {
      const { document } = jsdom(html).window;
      const node = document.documentElement;
      assert.deepEqual(
        document.querySelectorAll('[lang="EN"]'),
        [node],
        'upper cased value'
      );
      assert.deepEqual(
        document.querySelectorAll('[lang="en"]'),
        [node],
        'lower cased value'
      );
    });

    it('should match both cases with querySelectorAll()', () => {
      const { document } = jsdom(html).window;
      const input1 = document.getElementById('input1');
      const input2 = document.getElementById('input2');
      assert.deepEqual(
        document.querySelectorAll('[type="TEXT"]'),
        [input1, input2],
        'upper cased value'
      );
      assert.deepEqual(
        document.querySelectorAll('[type="text"]'),
        [input1, input2],
        'lower cased value'
      );
    });

    it('should only match upper case with querySelectorAll()', () => {
      const { document } = jsdom(html).window;
      const upper = document.getElementById('upper');
      assert.deepEqual(
        document.querySelectorAll('[data-state="ACTIVE"]'),
        [upper],
        'upper cased value'
      );
      assert.deepEqual(
        document.querySelectorAll('[title^="Hello"]'),
        [upper],
        'upper cased value'
      );
    });

    it('should only match lower case with querySelectorAll()', () => {
      const { document } = jsdom(html).window;
      const lower = document.getElementById('lower');
      assert.deepEqual(
        document.querySelectorAll('[data-state="active"]'),
        [lower],
        'lower cased value'
      );
      assert.deepEqual(
        document.querySelectorAll('[title^="hello"]'),
        [lower],
        'lower cased value'
      );
    });

    it('should match exactly with querySelectorAll()', () => {
      const { document } = jsdom(html).window;
      const input1 = document.getElementById('input1');
      assert.deepEqual(
        document.querySelectorAll('[id="INPUT1"]'),
        [],
        'upper cased value'
      );
      assert.deepEqual(
        document.querySelectorAll('[id="input1"]'),
        [input1],
        'upper cased value'
      );
    });
  });

  describe('#302 - https://github.com/asamuzaK/domSelector/issues/302', () => {
    const html = `
      <object id="foo"></object>
      <object id="foo"></object>
      <img id="foo">
      <div id="bar"><span>baz</span></div>
      <b id="bar">qux</b>
    `;

    it('should match a later element sharing the id', () => {
      const { document } = jsdom(html).window;
      const img = document.getElementsByTagName('img')[0];
      assert.deepEqual(document.querySelector('img#foo'), img, 'type and id');
      assert.deepEqual(
        document.querySelector('#foo:not(object)'),
        img,
        'negated type'
      );
    });

    it('should stay consistent with querySelectorAll() and matches()', () => {
      const { document } = jsdom(html).window;
      const img = document.getElementsByTagName('img')[0];
      assert.deepEqual(
        document.querySelectorAll('img#foo'),
        [img],
        'querySelectorAll()'
      );
      assert.strictEqual(img.matches('img#foo'), true, 'matches()');
      assert.deepEqual(
        document.querySelector('img#foo'),
        img,
        'querySelector()'
      );
    });

    it('should still answer with the first element for a plain id selector', () => {
      const { document } = jsdom(html).window;
      const [firstObject] = document.getElementsByTagName('object');
      assert.deepEqual(document.querySelector('#foo'), firstObject, 'plain id');
      assert.deepEqual(
        document.querySelector('object#foo'),
        firstObject,
        'first element matches'
      );
    });

    it('should return null when nothing sharing the id matches', () => {
      const { document } = jsdom(html).window;
      assert.deepEqual(document.querySelector('p#foo'), null, 'no match');
      assert.deepEqual(document.querySelector('#nope'), null, 'unknown id');
    });

    it('should match a later element sharing the id of an ancestor', () => {
      const { document } = jsdom(html).window;
      const b = document.getElementsByTagName('b')[0];
      assert.deepEqual(document.querySelector('b#bar'), b, 'type and id');
    });
  });

  describe('#306 - https://github.com/asamuzaK/domSelector/issues/306', () => {
    const html = `<!doctype html>
    <body>
      <svg id="target" viewBox="0 0 10 10" preserveAspectRatio="xMidYMid" class="logo"></svg>
    </body>
    `;

    it('should match case sensitive attribute', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('target');
      const res = document.querySelector('svg[viewBox]');
      assert.deepEqual(res, target);
    });

    it('should match case insensitive attribute', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('target');
      const res = document.querySelector('svg[viewBox="0 0 10 10" i]');
      assert.deepEqual(res, target);
    });

    it('should match case sensitive attribute', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('target');
      const res = document.querySelector('svg[viewBox="0 0 10 10"]');
      assert.deepEqual(res, target);
    });

    it('should match case sensitive attribute', () => {
      const { document } = jsdom(html).window;
      const target = document.getElementById('target');
      const res = document.querySelector('svg[preserveAspectRatio="xMidYMid"]');
      assert.deepEqual(res, target);
    });
  });

  describe('#310 - https://github.com/asamuzaK/domSelector/issues/310', () => {
    const html = `<!doctype html>
    <body>
      <div id="html1" viewBox="html-val"></div>
      <svg id="svg1" viewBox="svg-val"></svg>
    </body>`;

    it('should match nodes length', () => {
      const { document } = jsdom(html).window;
      const res = document.querySelectorAll('[viewBox]');
      assert.strictEqual(res.length, 2);
    });

    it('should match nodes length', () => {
      const { document } = jsdom(html).window;
      const res = document.querySelectorAll('[viewbox]');
      assert.strictEqual(res.length, 1);
    });
  });

  describe('#353 - https://github.com/asamuzaK/domSelector/issues/353', () => {
    const html = `<!doctype html>
      <body>
        <svg id="svg">
          <foreignObject id="foreign">
            <div id="div">
              <button id="button"></button>
            </div>
          </foreignObject>
          <linearGradient id="gradient"></linearGradient>
          <clipPath id="clip">
            <circle id="circle" cx="40" cy="35" r="35" />
          </clipPath>
        </svg>
      </body>`;
    let document;

    beforeEach(() => {
      const dom = jsdom(html);
      document = dom.window.document;
    });

    afterEach(() => {
      document = null;
    });

    it('upper case simple selector using matches', () => {
      const foreign = document.getElementById('foreign');
      const gradient = document.getElementById('gradient');
      const button = document.getElementById('button');
      const clip = document.getElementById('clip');
      assert.strictEqual(
        foreign.matches('FOREIGNOBJECT'),
        false,
        'foreignObject matches'
      );
      assert.strictEqual(
        gradient.matches('LINEARGRADIENT'),
        false,
        'linearGradient matches'
      );
      assert.strictEqual(button.matches('BUTTON'), true, 'button matches');
      assert.strictEqual(clip.matches('CLIPPATH'), false, 'clipPath matches');
    });

    it('camel case simple selector using matches', () => {
      const foreign = document.getElementById('foreign');
      const gradient = document.getElementById('gradient');
      const button = document.getElementById('button');
      const clip = document.getElementById('clip');
      assert.strictEqual(
        foreign.matches('foreignObject'),
        true,
        'foreignObject matches'
      );
      assert.strictEqual(
        gradient.matches('linearGradient'),
        true,
        'linearGradient matches'
      );
      assert.strictEqual(button.matches('butTon'), true, 'button matches');
      assert.strictEqual(clip.matches('clipPath'), true, 'clipPath matches');
    });

    it('should match element when selector has camelCase', () => {
      const button = document.getElementById('button');
      const circle = document.getElementById('circle');
      assert.strictEqual(
        button.matches('div button'),
        true,
        'button matches for ancestor div'
      );
      assert.strictEqual(
        button.matches('foreignObject button'),
        true,
        'button matches for ancestor foreignObject'
      );
      assert.strictEqual(
        circle.matches('clipPath circle'),
        true,
        'circle matches'
      );
    });

    it('should get closest camelCase element', () => {
      const foreign = document.getElementById('foreign');
      const button = document.getElementById('button');
      const clip = document.getElementById('clip');
      const circle = document.getElementById('circle');
      assert.deepEqual(
        button.closest('foreignObject'),
        foreign,
        'closest foreignObject from button'
      );
      assert.deepEqual(
        circle.closest('clipPath'),
        clip,
        'closest clipPath from circle'
      );
    });

    it('should get closest element when selector has camelCase', () => {
      const foreign = document.getElementById('foreign');
      const button = document.getElementById('button');
      const clip = document.getElementById('clip');
      const circle = document.getElementById('circle');
      assert.deepEqual(
        button.closest('svg foreignObject'),
        foreign,
        'closest foreignObject from button'
      );
      assert.deepEqual(
        circle.closest('svg clipPath'),
        clip,
        'closest clipPath from circle'
      );
    });

    it('should find camelCase element', () => {
      const foreign = document.getElementById('foreign');
      const gradient = document.getElementById('gradient');
      const clip = document.getElementById('clip');
      assert.deepEqual(
        document.querySelector('foreignObject'),
        foreign,
        'selects foreignObject'
      );
      assert.deepEqual(
        document.querySelector('linearGradient'),
        gradient,
        'selects linearGradient'
      );
      assert.deepEqual(
        document.querySelector('clipPath'),
        clip,
        'selects clipPath'
      );
    });

    it('should find element when selector has camelCase', () => {
      const foreign = document.getElementById('foreign');
      const gradient = document.getElementById('gradient');
      const clip = document.getElementById('clip');
      assert.deepEqual(
        document.querySelector('svg foreignObject'),
        foreign,
        'selects foreignObject'
      );
      assert.deepEqual(
        document.querySelector('svg linearGradient'),
        gradient,
        'selects linearGradient'
      );
      assert.deepEqual(
        document.querySelector('svg clipPath'),
        clip,
        'selects clipPath'
      );
    });
  });

  describe('#357 - https://github.com/asamuzaK/domSelector/issues/357', () => {
    const html = `<ul id="ul">
      <li id="li1"></li>
      <li id="li2"></li>
      <li id="li3"></li>
      <li id="li4"></li>
      <li id="li5"></li>
    </ul>
    <dl id="dl">
      <dt id="dt1"></dt>
      <dd id="dd1"></dd>
      <dt id="dt2"></dt>
      <dd id="dd2"></dd>
      <dt id="dt3"></dt>
      <dd id="dd3"></dd>
      <dt id="dt4"></dt>
      <dd id="dd4"></dd>
      <dt id="dt5"></dt>
      <dd id="dd5"></dd>
    </dl>`;

    let document;

    beforeEach(() => {
      const dom = jsdom(html);
      document = dom.window.document;
    });

    afterEach(() => {
      document = null;
    });

    it('should get matched results for :nth-child()', () => {
      const ul = document.getElementById('ul');
      const li1 = document.getElementById('li1');
      const li2 = document.getElementById('li2');
      const li3 = document.getElementById('li3');
      const li4 = document.getElementById('li4');
      const li5 = document.getElementById('li5');

      const selectors = [
        ':nth-child(n+3)',
        ':nth-child(1n+3)',
        ':nth-last-child(n+2)'
      ];

      for (let i = 0; i < selectors.length; i++) {
        const selector = selectors[i];
        if (i === 0) {
          // :nth-child(n+3)
          assert.strictEqual(li1.matches(selector), false, `${i}: li1`);
          assert.strictEqual(li2.matches(selector), false, `${i}: li2`);
          assert.strictEqual(li3.matches(selector), true, `${i}: li3`);
          assert.strictEqual(li4.matches(selector), true, `${i}: li4`);
          assert.strictEqual(li5.matches(selector), true, `${i}: li5`);
          assert.deepEqual(
            ul.querySelectorAll(selector),
            [li3, li4, li5],
            `${i}: qsa`
          );
        } else if (i === 1) {
          // :nth-child(1n+3)
          assert.strictEqual(li1.matches(selector), false, `${i}: li1`);
          assert.strictEqual(li2.matches(selector), false, `${i}: li2`);
          assert.strictEqual(li3.matches(selector), true, `${i}: li3`);
          assert.strictEqual(li4.matches(selector), true, `${i}: li4`);
          assert.strictEqual(li5.matches(selector), true, `${i}: li5`);
          assert.deepEqual(
            ul.querySelectorAll(selector),
            [li3, li4, li5],
            `${i}: qsa`
          );
        } else if (i === 2) {
          // :nth-last-child(n+2)
          assert.strictEqual(li1.matches(selector), true, `${i}: li1`);
          assert.strictEqual(li2.matches(selector), true, `${i}: li2`);
          assert.strictEqual(li3.matches(selector), true, `${i}: li3`);
          assert.strictEqual(li4.matches(selector), true, `${i}: li4`);
          assert.strictEqual(li5.matches(selector), false, `${i}: li5`);
          assert.deepEqual(
            ul.querySelectorAll(selector),
            [li1, li2, li3, li4],
            `${i}: qsa`
          );
        }
      }
    });

    it('should get matched results for :nth-of-type()', () => {
      const dl = document.getElementById('dl');
      const dd1 = document.getElementById('dd1');
      const dd2 = document.getElementById('dd2');
      const dd3 = document.getElementById('dd3');
      const dd4 = document.getElementById('dd4');
      const dd5 = document.getElementById('dd5');
      const dt1 = document.getElementById('dt1');
      const dt2 = document.getElementById('dt2');
      const dt3 = document.getElementById('dt3');
      const dt4 = document.getElementById('dt4');
      const dt5 = document.getElementById('dt5');

      const selectors = [
        ':nth-of-type(n+3)',
        ':nth-of-type(1n+3)',
        ':nth-last-of-type(n+2)'
      ];

      for (let i = 0; i < selectors.length; i++) {
        const selector = selectors[i];
        if (i === 0) {
          // :nth-of-type(n+3)
          assert.strictEqual(dd1.matches(selector), false, `${i}: dd1`);
          assert.strictEqual(dd2.matches(selector), false, `${i}: dd2`);
          assert.strictEqual(dd3.matches(selector), true, `${i}: dd3`);
          assert.strictEqual(dd4.matches(selector), true, `${i}: dd4`);
          assert.strictEqual(dd5.matches(selector), true, `${i}: dd5`);
          assert.strictEqual(dt1.matches(selector), false, `${i}: dt1`);
          assert.strictEqual(dt2.matches(selector), false, `${i}: dt2`);
          assert.strictEqual(dt3.matches(selector), true, `${i}: dt3`);
          assert.strictEqual(dt4.matches(selector), true, `${i}: dt4`);
          assert.strictEqual(dt5.matches(selector), true, `${i}: dt5`);
          assert.deepEqual(
            dl.querySelectorAll(selector),
            [dt3, dd3, dt4, dd4, dt5, dd5],
            `${i}: qsa`
          );
        } else if (i === 1) {
          // :nth-of-type(1n+3)
          assert.strictEqual(dd1.matches(selector), false, `${i}: dd1`);
          assert.strictEqual(dd2.matches(selector), false, `${i}: dd2`);
          assert.strictEqual(dd3.matches(selector), true, `${i}: dd3`);
          assert.strictEqual(dd4.matches(selector), true, `${i}: dd4`);
          assert.strictEqual(dd5.matches(selector), true, `${i}: dd5`);
          assert.strictEqual(dt1.matches(selector), false, `${i}: dt1`);
          assert.strictEqual(dt2.matches(selector), false, `${i}: dt2`);
          assert.strictEqual(dt3.matches(selector), true, `${i}: dt3`);
          assert.strictEqual(dt4.matches(selector), true, `${i}: dt4`);
          assert.strictEqual(dt5.matches(selector), true, `${i}: dt5`);
          assert.deepEqual(
            dl.querySelectorAll(selector),
            [dt3, dd3, dt4, dd4, dt5, dd5],
            `${i}: qsa`
          );
        } else if (i === 2) {
          // :nth-last-of-type(n+2)
          assert.strictEqual(dd1.matches(selector), true, `${i}: dd1`);
          assert.strictEqual(dd2.matches(selector), true, `${i}: dd2`);
          assert.strictEqual(dd3.matches(selector), true, `${i}: dd3`);
          assert.strictEqual(dd4.matches(selector), true, `${i}: dd4`);
          assert.strictEqual(dd5.matches(selector), false, `${i}: dd5`);
          assert.strictEqual(dt1.matches(selector), true, `${i}: dt1`);
          assert.strictEqual(dt2.matches(selector), true, `${i}: dt2`);
          assert.strictEqual(dt3.matches(selector), true, `${i}: dt3`);
          assert.strictEqual(dt4.matches(selector), true, `${i}: dt4`);
          assert.strictEqual(dt5.matches(selector), false, `${i}: dt5`);
          assert.deepEqual(
            dl.querySelectorAll(selector),
            [dt1, dd1, dt2, dd2, dt3, dd3, dt4, dd4],
            `${i}: qsa`
          );
        }
      }
    });
  });

  describe('#370 - https://github.com/asamuzaK/domSelector/issues/370', () => {
    const html = `
      <div id="t1" data-a=""></div>
      <div id="t2" data-a="-x"></div>
      <div id="t3" data-a="foo-x"></div>
    `;

    it('should get matched nodes', () => {
      const { document } = jsdom(html).window;
      const t1 = document.getElementById('t1');
      const t2 = document.getElementById('t2');
      const res = document.querySelectorAll('[data-a|=""]');
      assert.deepEqual(res, [t1, t2]);
    });
  });

  describe('#373 - https://github.com/asamuzaK/domSelector/issues/373', () => {
    it('should get matched nodes', () => {
      const { document } = jsdom().window;
      const table = document.createElement('table');
      const tbody = document.createElement('tbody');
      const tr = document.createElement('tr');
      const td = document.createElement('tr');
      tr.appendChild(td);
      tr.classList.add('r');
      tbody.appendChild(tr);
      table.appendChild(tbody);
      table.id = 'q';
      document.body.appendChild(table);
      const res = table.querySelectorAll("[id='q'] > tbody > .r");
      assert.deepEqual(res, [tr], 'result');
    });

    it('should get matched nodes with ID attr', () => {
      const { document } = jsdom().window;
      const table = document.createElement('table');
      const tbody = document.createElement('tbody');
      const tr = document.createElement('tr');
      const td = document.createElement('tr');
      tr.appendChild(td);
      tr.classList.add('r');
      tbody.appendChild(tr);
      table.appendChild(tbody);
      table.id = 'q';
      const res = table.querySelectorAll("[id='q'] > tbody > .r");
      assert.deepEqual(res, [tr], 'result');
    });

    it('should get matched nodes with ID selector', () => {
      const { document } = jsdom().window;
      const table = document.createElement('table');
      const tbody = document.createElement('tbody');
      const tr = document.createElement('tr');
      const td = document.createElement('tr');
      tr.appendChild(td);
      tr.classList.add('r');
      tbody.appendChild(tr);
      table.appendChild(tbody);
      table.id = 'q';
      const res = table.querySelectorAll('#q > tbody > .r');
      assert.deepEqual(res, [tr], 'result');
    });

    it('should get matched nodes with ID selector', () => {
      const { document } = jsdom().window;
      const table = document.createElement('table');
      const tbody = document.createElement('tbody');
      const tr = document.createElement('tr');
      const td = document.createElement('tr');
      tr.appendChild(td);
      tr.classList.add('r');
      tbody.appendChild(tr);
      table.appendChild(tbody);
      table.id = 'q';
      const res = table.querySelectorAll(':scope > tbody > .r');
      assert.deepEqual(res, [tr], 'result');
    });
  });

  describe('#375 - https://github.com/asamuzaK/domSelector/issues/375', () => {
    const html =
      '<button id=a>A</button><button id=b>B</button><button id=c>C</button>';

    it('should match', () => {
      const { document, KeyboardEvent } = jsdom(html).window;
      const [a, b, c] = ['a', 'b', 'c'].map(id => document.getElementById(id));
      const tab = (from, to) => {
        from.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })
        );
        to.focus();
        const visible = to.matches(':focus-visible');
        to.dispatchEvent(
          new KeyboardEvent('keyup', { key: 'Tab', bubbles: true })
        );
        return visible;
      };
      a.focus();
      assert.strictEqual(tab(a, b), true, 'first');
      assert.strictEqual(tab(b, c), true, 'second');
      assert.strictEqual(tab(c, a), true, 'third');
    });
  });

  describe('element-scoped querySelector() with :has()', () => {
    const html =
      '<div id="r"><p id="p1"></p><p id="p2"></p><p id="p3" class="x"><i id="i1"></i></p><p id="p4"></p></div>';
    const selectors = [
      'p:not(:has([title]) > *):nth-child(3)',
      'p:not(:has([id="i1"]) > :nth-child(-n+2))'
    ];

    for (const selector of selectors) {
      it(`should find p3 with ${selector}`, () => {
        const { document } = jsdom(html).window;
        const root = document.getElementById('r');
        const first = root.querySelector(selector);
        assert.strictEqual(first, root.querySelectorAll(selector)[0]);
        assert.strictEqual(first, document.getElementById('p3'));
      });
    }

    it('should return null when no child matches :has([class] .a) > i', () => {
      const html =
        '<i id="r"><b><i class="a"></i><i></i><i></i></b><i><b class="a"></b></i></i>';
      const { document } = jsdom(html).window;
      const root = document.getElementById('r');
      const selector = ':has([class] .a) > i';
      const first = root.querySelector(selector);
      assert.strictEqual(first, root.querySelectorAll(selector)[0] ?? null);
      assert.strictEqual(first, null);
    });
  });

  describe('#379 - https://github.com/asamuzaK/domSelector/issues/379', () => {
    it('should match', () => {
      const html = '<input id="input" required maxlength="25">';
      const { document } = jsdom(html).window;
      const input = document.getElementById('input');
      assert.strictEqual(input.validity.valid, false, 'validity');
      assert.strictEqual(input.matches(':valid'), false, 'valid');
      assert.strictEqual(input.matches(':invalid'), true, 'invalid');
    });

    it('should match', () => {
      const html = '<input id="input" required>';
      const { document } = jsdom(html).window;
      const input = document.getElementById('input');
      assert.strictEqual(input.validity.valid, false, 'validity');
      assert.strictEqual(input.matches(':valid'), false, 'valid');
      assert.strictEqual(input.matches(':invalid'), true, 'invalid');
    });

    it('should match', () => {
      const html =
        '<form id="form"><input id="input" required maxlength="25"></form>';
      const { document } = jsdom(html).window;
      const form = document.getElementById('form');
      assert.strictEqual(form.matches(':valid'), false, 'valid');
      assert.strictEqual(form.matches(':invalid'), true, 'invalid');
    });

    it('should match', () => {
      const html = '<form id="form"><input id="input" required></form>';
      const { document } = jsdom(html).window;
      const form = document.getElementById('form');
      assert.strictEqual(form.matches(':valid'), false, 'valid');
      assert.strictEqual(form.matches(':invalid'), true, 'invalid');
    });
  });

  describe('#380 - https://github.com/asamuzaK/domSelector/issues/380', () => {
    it('should match', () => {
      const values = [
        ['v1', 'ä'],
        ['v2', '❤'],
        ['v3', '👍'],
        ['v4', 'a👍']
      ];
      const html = `<!doctype html><html><body>${values.map(([k, v]) => `<b id="${k}" data-v="${v}"></b>`).join('')}</body></html>`;
      const { document } = jsdom(html).window;
      const results = [];
      for (const [k, v] of values) {
        const node = document.getElementById(k);
        const res = node.matches(`[data-v="${v}"]`);
        results.push([res, `${k} matches ${v}`]);
      }
      assert.deepEqual(results, [
        [true, 'v1 matches ä'],
        [true, 'v2 matches ❤'],
        [true, 'v3 matches 👍'],
        [true, 'v4 matches a👍']
      ]);
    });
  });

  describe('#404 - https://github.com/asamuzaK/domSelector/pull/404', () => {
    // Test based on #404
    const html = `
    <div class="foo">
      <section id="s1">
        <section id="s2">
          <p id="a"></p>
        </section>
        <p id="b"></p>
      </section>
    </div>
    <div class="foo">
      <section>
        <p id="c"></p>
      </section>
    </div>`;
    const items = [
      ['.foo section > p', ['a', 'b', 'c']],
      ['div section > p', ['a', 'b', 'c']],
      ['#s1 p', ['a', 'b']],
      [':is(section) > *', ['s2', 'a', 'b', 'c']],
      ['[id] > *', ['s2', 'a', 'b']],
      ['.foo :not(p) > p, i', ['a', 'b', 'c']]
    ];

    for (const [selector, ids] of items) {
      it(`should query ${selector} in tree order`, () => {
        const { document: doc } = new JSDOM(html).window;
        const domSelector = new DOMSelector(doc.defaultView);
        const fragment = doc.createDocumentFragment();
        fragment.append(...doc.body.cloneNode(true).children);
        for (const node of [doc, fragment]) {
          assert.deepEqual(
            domSelector.querySelectorAll(selector, node).map(e => e.id),
            ids,
            'all'
          );
          assert.strictEqual(
            domSelector.querySelector(selector, node).id,
            ids[0],
            'first'
          );
        }
      });
    }

    // [selector, expected ID]
    const nestedItems = [
      ['.list > li > b', 'a'],
      ['ul > li > b', 'a'],
      [':not(li) > li > b', 'a'],
      ['li + li > b', 'a'],
      ['li ~ li > b', 'a'],
      ['.root li + li > b', 'a'],
      ['.root li ~ li > b', 'a'],
      ['.root .item + .item > b', 'a'],
      ['.root .item ~ .item > b', 'a'],
      ['.root [class] > li > b', 'a'],
      ['.root .list:not(i) > li > b', 'a'],
      ['.root ul:has(b) > li > b', 'a'],
      ['.root > ul > li > b', 'b'],
      ['.root > ul > li b', 'a'],
      ['.root > ul > li + li > b', 'b'],
      ['ul ul > li + li > b', 'a']
    ];
    for (const count of [0, 50]) {
      const nestedHtml = `
      <div class="root">
        <ul class="list">
          <li class="item">
            ${'<i></i>'.repeat(count)}
            <ul class="list">
              <li class="item"></li>
              <li class="item">
                ${'<i></i>'.repeat(count)}
                <b id="a"></b>
              </li>
              <li class="item"><b></b></li>
            </ul>
          </li>
          <li class="item"><b id="b"></b></li>
          <li class="item"><b></b></li>
        </ul>
        <ul class="list">
          <li class="item"><b></b></li>
        </ul>
      </div>`;

      for (const [selector, id] of nestedItems) {
        it(`should find first ${selector}, ${count} nodes in between`, () => {
          const { document: doc } = new JSDOM(nestedHtml).window;
          const domSelector = new DOMSelector(doc.defaultView);
          const fragment = doc.createDocumentFragment();
          fragment.append(...doc.body.cloneNode(true).children);
          for (const node of [doc, fragment]) {
            assert.strictEqual(
              domSelector.querySelector(selector, node).id,
              id,
              'first'
            );
            assert.strictEqual(
              domSelector.querySelectorAll(selector, node)[0].id,
              id,
              'all'
            );
          }
        });
      }
    }
  });
});
