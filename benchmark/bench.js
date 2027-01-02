/**
 * bench.js
 */

/* import */
import fs from 'node:fs';
import path from 'node:path';
import { Bench } from 'tinybench';
import { JSDOM } from 'jsdom';
import { DOMSelector } from '../src/index.js';

let domstr, targetId;
let document, targetNode, reflowNode, patchedDoc, patchedTarget, patchedReflow;

const prepareDomstr = () => {
  const doctype = '<!doctype html>';
  const html = '<html lang="en"><head></head><body></body></html>';

  /* prepare jsdom */
  const { window } = new JSDOM(`${doctype}${html}`, {
    runScripts: 'dangerously',
    url: 'http://localhost'
  });
  const doc = window.document;

  /* create dom */
  const x = 10;
  const y = 10;
  const z = 10;
  targetId = `p${x - 1}-${y - 1}-${z - 1}`;
  const xFrag = doc.createDocumentFragment();
  for (let i = 0; i < x; i++) {
    const xNode = doc.createElement('div');
    xNode.id = `box${i}`;
    xNode.classList.add('box', 'container');
    const yFrag = doc.createDocumentFragment();
    for (let j = 0; j < y; j++) {
      const yNode = doc.createElement('div');
      yNode.id = `div${i}-${j}`;
      yNode.classList.add('block', 'outer');
      for (let k = 0; k < z; k++) {
        const zNode = doc.createElement('div');
        zNode.id = `div${i}-${j}-${k}`;
        zNode.classList.add('block', 'inner');
        const p = doc.createElement('p');
        p.id = `p${i}-${j}-${k}`;
        p.classList.add('content');
        p.textContent = `${i}-${j}-${k}`;
        zNode.append(p);
        yNode.append(zNode);
      }
      yFrag.append(yNode);
    }
    xNode.append(yFrag);
    xFrag.append(xNode);
  }
  const container = doc.createElement('div');
  container.setAttribute('id', 'container');
  container.classList.add('container');
  container.append(xFrag);
  doc.body.append(container);

  /* dom string */
  domstr = new window.XMLSerializer().serializeToString(doc);
};

const prepareDom = () => {
  /* prepare jsdom */
  const { window } = new JSDOM(domstr, {
    runScripts: 'dangerously',
    url: 'http://localhost'
  });
  document = window.document;
  targetNode = document.getElementById(targetId);
  reflowNode = document.createElement('div');

  /* prepare patched jsdom */
  const { window: patchedWin } = new JSDOM(domstr, {
    runScripts: 'dangerously',
    url: 'http://localhost',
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
  patchedDoc = patchedWin.document;
  patchedTarget = patchedDoc.getElementById(targetId);
  patchedReflow = patchedDoc.createElement('div');
};

/* selectors */
const selectors = [
  '.content',
  '.container',
  'p.content[id]:only-child',
  'p.content[id]:is(:last-child, :only-child)',
  'p.content[id]:is(:invalid-nth-child, :only-child)',
  'p.content[id]:not(:is(.foo, .bar))',
  'div.container[id]:only-child',
  'div.container[id]:not(.foo, .box)',
  'div.container[id]:not(.box):is(:invalid-nth-child, :only-child)',
  '.box:first-child ~ .box:nth-of-type(4n+1) + .box[id] .block.inner > .content',
  '.box:first-child ~ .box:nth-of-type(4n+1) + .box[id] .block.inner:has(> .content)',
  '.box + .box',
  '.box ~ .box',
  '.box > .block',
  '.box .content',
  ':is(.box > .content, .block > .content)',
  ':is(.container > .content, .container > .box)',
  'p:not(:is(:not(.content))):not(.foo)',
  'div:not(:is(:not(.container))):not(.box)',
  'p',
  '.box:first-child',
  '.box:nth-child(2n+1)',
  '.box:first-of-type',
  '.box:nth-of-type(2n+1)',
  '*',
  '[id]',
  '[class="content"]',
  '.box .block .block *',
  '.box .block .content'
];

/* matcher tests */
const elementMatchesRandom = (api, selector, result) => {
  let doc, reflow;
  if (api === 'jsdom') {
    doc = document;
    reflow = reflowNode;
  } else {
    doc = patchedDoc;
    reflow = patchedReflow;
  }
  const i = Math.floor(Math.random() * 10);
  const id = `${result}${i}-9-9`;
  doc.body.appendChild(reflow);
  const res = doc.getElementById(id).matches(selector);
  doc.body.removeChild(reflow);
  if (res !== true) {
    throw new Error('result does not match.');
  }
  const res2 = doc.getElementById(id).matches(selector);
  if (res2 !== true) {
    throw new Error('result does not match.');
  }
};

const elementMatchesRandom2 = (api, selector, result) => {
  let doc, reflow;
  if (api === 'jsdom') {
    doc = document;
    reflow = reflowNode;
  } else {
    doc = patchedDoc;
    reflow = patchedReflow;
  }
  const i = Math.round(Math.random()) * 4 + 5;
  const id = `${result}${i}-9-9`;
  doc.body.appendChild(reflow);
  const res = doc.getElementById(id).matches(selector);
  doc.body.removeChild(reflow);
  if (res !== true) {
    throw new Error('result does not match.');
  }
  const res2 = doc.getElementById(id).matches(selector);
  if (res2 !== true) {
    throw new Error('result does not match.');
  }
};

// eslint-disable-next-line no-unused-vars
const elementMatches = (api, selector, result) => {
  let node, doc, reflow;
  if (api === 'jsdom') {
    node = targetNode;
    doc = document;
    reflow = reflowNode;
  } else {
    node = patchedTarget;
    doc = patchedDoc;
    reflow = patchedReflow;
  }
  doc.body.appendChild(reflow);
  const res = node.matches(selector);
  doc.body.removeChild(reflow);
  if (res !== result) {
    throw new Error('result does not match.');
  }
  const res2 = node.matches(selector);
  if (res2 !== result) {
    throw new Error('result does not match.');
  }
};

const elementClosestRandom = (api, selector, result) => {
  let doc, reflow;
  if (api === 'jsdom') {
    doc = document;
    reflow = reflowNode;
  } else {
    doc = patchedDoc;
    reflow = patchedReflow;
  }
  const i = Math.floor(Math.random() * 10);
  const id = `p${i}-9-9`;
  doc.body.appendChild(reflow);
  const res = doc.getElementById(id).closest(selector);
  doc.body.removeChild(reflow);
  switch (result) {
    case 'container': {
      if (res?.id !== result) {
        throw new Error('result does not match.');
      }
      break;
    }
    case 'box': {
      if (res?.id !== `${result}${i}`) {
        throw new Error('result does not match.');
      }
      break;
    }
    default: {
      if (res?.id !== `${result}${i}-9-9`) {
        throw new Error('result does not match.');
      }
    }
  }
  const res2 = doc.getElementById(id).closest(selector);
  switch (result) {
    case 'container': {
      if (res2?.id !== result) {
        throw new Error('result does not match.');
      }
      break;
    }
    case 'box': {
      if (res2?.id !== `${result}${i}`) {
        throw new Error('result does not match.');
      }
      break;
    }
    default: {
      if (res2?.id !== `${result}${i}-9-9`) {
        throw new Error('result does not match.');
      }
    }
  }
};

const elementClosestRandom2 = (api, selector, result) => {
  let doc, reflow;
  if (api === 'jsdom') {
    doc = document;
    reflow = reflowNode;
  } else {
    doc = patchedDoc;
    reflow = patchedReflow;
  }
  const i = Math.round(Math.random()) * 4 + 5;
  const id = `p${i}-9-9`;
  doc.body.appendChild(reflow);
  const res = doc.getElementById(id).closest(selector);
  doc.body.removeChild(reflow);
  switch (result) {
    case 'container': {
      if (res?.id !== result) {
        throw new Error('result does not match.');
      }
      break;
    }
    case 'box': {
      if (res?.id !== `${result}${i}`) {
        throw new Error('result does not match.');
      }
      break;
    }
    default: {
      if (res?.id !== `${result}${i}-9-9`) {
        throw new Error('result does not match.');
      }
    }
  }
  const res2 = doc.getElementById(id).closest(selector);
  switch (result) {
    case 'container': {
      if (res2?.id !== result) {
        throw new Error('result does not match.');
      }
      break;
    }
    case 'box': {
      if (res2?.id !== `${result}${i}`) {
        throw new Error('result does not match.');
      }
      break;
    }
    default: {
      if (res2?.id !== `${result}${i}-9-9`) {
        throw new Error('result does not match.');
      }
    }
  }
};

// eslint-disable-next-line no-unused-vars
const elementClosest = (api, selector, result) => {
  let node, doc, reflow;
  if (api === 'jsdom') {
    node = targetNode;
    doc = document;
    reflow = reflowNode;
  } else {
    node = patchedTarget;
    doc = patchedDoc;
    reflow = patchedReflow;
  }
  doc.body.appendChild(reflow);
  const res = node.closest(selector);
  doc.body.removeChild(reflow);
  if (res?.id !== result) {
    throw new Error('result does not match.');
  }
  const res2 = node.closest(selector);
  if (res2?.id !== result) {
    throw new Error('result does not match.');
  }
};

const parentNodeQuerySelectorRandom = (api, selector, result) => {
  let doc, reflow;
  if (api === 'jsdom') {
    doc = document;
    reflow = reflowNode;
  } else {
    doc = patchedDoc;
    reflow = patchedReflow;
  }
  const i = Math.floor(Math.random() * 10);
  const id = `box${i}`;
  const node = doc.getElementById(id);
  doc.body.appendChild(reflow);
  const res = node.querySelector(selector);
  doc.body.removeChild(reflow);
  if (res?.id !== `${result}${i}-0-0`) {
    throw new Error('result does not match.');
  }
  const res2 = node.querySelector(selector);
  if (res2?.id !== `${result}${i}-0-0`) {
    throw new Error('result does not match.');
  }
};

const parentNodeQuerySelectorRandom2 = (api, selector, result) => {
  let doc, reflow;
  if (api === 'jsdom') {
    doc = document;
    reflow = reflowNode;
  } else {
    doc = patchedDoc;
    reflow = patchedReflow;
  }
  const node = Math.round(Math.random()) > 0 ? doc : doc.body;
  doc.body.appendChild(reflow);
  const res = node.querySelector(selector);
  doc.body.removeChild(reflow);
  if (res?.id !== result) {
    throw new Error('result does not match.');
  }
  const res2 = node.querySelector(selector);
  if (res2?.id !== result) {
    throw new Error('result does not match.');
  }
};

const parentNodeQuerySelectorRandom3 = (api, selector) => {
  let doc, reflow;
  if (api === 'jsdom') {
    doc = document;
    reflow = reflowNode;
  } else {
    doc = patchedDoc;
    reflow = patchedReflow;
  }
  const i = Math.floor(Math.random() * 10);
  const expectedId = `p${i}-0-0`;
  const node = doc.getElementById(`box${i}`);
  doc.body.appendChild(reflow);
  const res = node.querySelector(selector);
  doc.body.removeChild(reflow);
  if (res?.id !== expectedId) {
    throw new Error('result does not match.');
  }
  const res2 = node.querySelector(selector);
  if (res2?.id !== expectedId) {
    throw new Error('result does not match.');
  }
};

const parentNodeQuerySelector = (api, selector, result) => {
  let doc, reflow;
  if (api === 'jsdom') {
    doc = document;
    reflow = reflowNode;
  } else {
    doc = patchedDoc;
    reflow = patchedReflow;
  }
  doc.body.appendChild(reflow);
  const res = doc.querySelector(selector);
  doc.body.removeChild(reflow);
  if (res?.id !== result) {
    throw new Error('result does not match.');
  }
  const res2 = doc.querySelector(selector);
  if (res2?.id !== result) {
    throw new Error('result does not match.');
  }
};

const parentNodeQuerySelectorAll = (api, selector, result, asterisk) => {
  let doc, reflow;
  if (api === 'jsdom') {
    doc = document;
    reflow = reflowNode;
  } else {
    doc = patchedDoc;
    reflow = patchedReflow;
  }
  const node = Math.round(Math.random()) > 0 ? doc : doc.body;
  doc.body.appendChild(reflow);
  const res = node.querySelectorAll(selector);
  doc.body.removeChild(reflow);
  if (asterisk) {
    if (node === doc) {
      if (res.length !== result) {
        throw new Error('result does not match.');
      }
    } else if (res.length !== result - 3) {
      throw new Error('result does not match.');
    }
  } else if (res.length !== result) {
    throw new Error('result does not match.');
  }
  const res2 = node.querySelectorAll(selector);
  if (asterisk) {
    if (node === doc) {
      if (res2.length !== result - 1) {
        throw new Error('result does not match.');
      }
    } else if (res2.length !== result - 4) {
      throw new Error('result does not match.');
    }
  } else if (res.length !== result) {
    throw new Error('result does not match.');
  }
};

/* benchmark execution */
const filePath = path.resolve('./package.json');
const value = fs.readFileSync(filePath, {
  encoding: 'utf8',
  flag: 'r'
});
const { name: pkgName, version } = JSON.parse(value);
console.log(`benchmark ${pkgName} v${version}`);
prepareDomstr();
prepareDom();

const bench = new Bench({ time: 100, iterations: 100 });

bench
  .add(`jsdom matches('${selectors[19]}')`, () => {
    elementMatchesRandom('jsdom', selectors[19], 'p');
  })
  .add(`patched-jsdom matches('${selectors[19]}')`, () => {
    elementMatchesRandom('patched-jsdom', selectors[19], 'p');
  })
  .add(`jsdom matches('${selectors[0]}')`, () => {
    elementMatchesRandom('jsdom', selectors[0], 'p');
  })
  .add(`patched-jsdom matches('${selectors[0]}')`, () => {
    elementMatchesRandom('patched-jsdom', selectors[0], 'p');
  })
  .add(`jsdom matches('${selectors[3]}')`, () => {
    elementMatchesRandom('jsdom', selectors[3], 'p');
  })
  .add(`patched-jsdom matches('${selectors[3]}')`, () => {
    elementMatchesRandom('patched-jsdom', selectors[3], 'p');
  })
  .add(`jsdom matches('${selectors[4]}')`, () => {
    elementMatchesRandom('jsdom', selectors[4], 'p');
  })
  .add(`patched-jsdom matches('${selectors[4]}')`, () => {
    elementMatchesRandom('patched-jsdom', selectors[4], 'p');
  })
  .add(`jsdom matches('${selectors[5]}')`, () => {
    elementMatchesRandom('jsdom', selectors[5], 'p');
  })
  .add(`patched-jsdom matches('${selectors[5]}')`, () => {
    elementMatchesRandom('patched-jsdom', selectors[5], 'p');
  })
  .add(`jsdom matches('${selectors[9]}')`, () => {
    elementMatchesRandom2('jsdom', selectors[9], 'p');
  })
  .add(`patched-jsdom matches('${selectors[9]}')`, () => {
    elementMatchesRandom2('patched-jsdom', selectors[9], 'p');
  })
  .add(`jsdom matches('${selectors[10]}')`, () => {
    elementMatchesRandom2('jsdom', selectors[10], 'div');
  })
  .add(`patched-jsdom matches('${selectors[10]}')`, () => {
    elementMatchesRandom2('patched-jsdom', selectors[10], 'div');
  })
  .add(`jsdom matches('${selectors[15]}')`, () => {
    elementMatchesRandom2('jsdom', selectors[15], 'p');
  })
  .add(`patched-jsdom matches('${selectors[15]}')`, () => {
    elementMatchesRandom2('patched-jsdom', selectors[15], 'p');
  })
  .add(`jsdom matches('${selectors[17]}')`, () => {
    elementMatchesRandom2('jsdom', selectors[17], 'p');
  })
  .add(`patched-jsdom matches('${selectors[17]}')`, () => {
    elementMatchesRandom2('patched-jsdom', selectors[17], 'p');
  })
  .add(`jsdom matches('${selectors[26]}')`, () => {
    elementMatchesRandom('jsdom', selectors[26], 'p');
  })
  .add(`patched-jsdom matches('${selectors[26]}')`, () => {
    elementMatchesRandom('patched-jsdom', selectors[26], 'p');
  })
  .add(`jsdom closest('${selectors[19]}')`, () => {
    elementClosestRandom('jsdom', selectors[19], 'p');
  })
  .add(`patched-jsdom closest('${selectors[19]}')`, () => {
    elementClosestRandom('patched-jsdom', selectors[19], 'p');
  })
  .add(`jsdom closest('${selectors[1]}')`, () => {
    elementClosestRandom('jsdom', selectors[1], 'box');
  })
  .add(`patched-jsdom closest('${selectors[1]}')`, () => {
    elementClosestRandom('patched-jsdom', selectors[1], 'box');
  })
  .add(`jsdom closest('${selectors[7]}')`, () => {
    elementClosestRandom('jsdom', selectors[7], 'container');
  })
  .add(`patched-jsdom closest('${selectors[7]}')`, () => {
    elementClosestRandom('patched-jsdom', selectors[7], 'container');
  })
  .add(`jsdom closest('${selectors[9]}')`, () => {
    elementClosestRandom2('jsdom', selectors[9], 'p');
  })
  .add(`patched-jsdom closest('${selectors[9]}')`, () => {
    elementClosestRandom2('patched-jsdom', selectors[9], 'p');
  })
  .add(`jsdom closest('${selectors[10]}')`, () => {
    elementClosestRandom2('jsdom', selectors[10], 'div');
  })
  .add(`patched-jsdom closest('${selectors[10]}')`, () => {
    elementClosestRandom2('patched-jsdom', selectors[10], 'div');
  })
  .add(`jsdom closest('${selectors[16]}')`, () => {
    elementClosestRandom2('jsdom', selectors[16], 'box');
  })
  .add(`patched-jsdom closest('${selectors[16]}')`, () => {
    elementClosestRandom2('patched-jsdom', selectors[16], 'box');
  })
  .add(`jsdom closest('${selectors[18]}')`, () => {
    elementClosestRandom('jsdom', selectors[18], 'container');
  })
  .add(`patched-jsdom closest('${selectors[18]}')`, () => {
    elementClosestRandom('patched-jsdom', selectors[18], 'container');
  })
  .add(`jsdom querySelector('${selectors[19]}')`, () => {
    parentNodeQuerySelectorRandom('jsdom', selectors[19], 'p');
  })
  .add(`patched-jsdom querySelector('${selectors[19]}')`, () => {
    parentNodeQuerySelectorRandom('patched-jsdom', selectors[19], 'p');
  })
  .add(`jsdom querySelector('${selectors[0]}')`, () => {
    parentNodeQuerySelectorRandom('jsdom', selectors[0], 'p');
  })
  .add(`patched-jsdom querySelector('${selectors[0]}')`, () => {
    parentNodeQuerySelectorRandom('patched-jsdom', selectors[0], 'p');
  })
  .add(`jsdom querySelector('${selectors[3]}')`, () => {
    parentNodeQuerySelectorRandom('jsdom', selectors[3], 'p');
  })
  .add(`patched-jsdom querySelector('${selectors[3]}')`, () => {
    parentNodeQuerySelectorRandom('patched-jsdom', selectors[3], 'p');
  })
  .add(`jsdom querySelector('${selectors[4]}')`, () => {
    parentNodeQuerySelectorRandom('jsdom', selectors[4], 'p');
  })
  .add(`patched-jsdom querySelector('${selectors[4]}')`, () => {
    parentNodeQuerySelectorRandom('patched-jsdom', selectors[4], 'p');
  })
  .add(`jsdom querySelector('${selectors[9]}')`, () => {
    parentNodeQuerySelectorRandom2('jsdom', selectors[9], 'p5-0-0');
  })
  .add(`patched-jsdom querySelector('${selectors[9]}')`, () => {
    parentNodeQuerySelectorRandom2('patched-jsdom', selectors[9], 'p5-0-0');
  })
  .add(`jsdom querySelector('${selectors[10]}')`, () => {
    parentNodeQuerySelectorRandom2('jsdom', selectors[10], 'div5-0-0');
  })
  .add(`patched-jsdom querySelector('${selectors[10]}')`, () => {
    parentNodeQuerySelectorRandom2('patched-jsdom', selectors[10], 'div5-0-0');
  })
  .add(`jsdom querySelector('${selectors[15]}')`, () => {
    parentNodeQuerySelectorRandom('jsdom', selectors[15], 'p');
  })
  .add(`patched-jsdom querySelector('${selectors[15]}')`, () => {
    parentNodeQuerySelectorRandom('patched-jsdom', selectors[15], 'p');
  })
  .add(`jsdom querySelector('${selectors[17]}')`, () => {
    parentNodeQuerySelectorRandom('jsdom', selectors[17], 'p');
  })
  .add(`patched-jsdom querySelector('${selectors[17]}')`, () => {
    parentNodeQuerySelectorRandom('patched-jsdom', selectors[17], 'p');
  })
  .add(`jsdom querySelector('${selectors[25]}')`, () => {
    parentNodeQuerySelector('jsdom', selectors[25], 'container');
  })
  .add(`patched-jsdom querySelector('${selectors[25]}')`, () => {
    parentNodeQuerySelector('patched-jsdom', selectors[25], 'container');
  })
  .add(`jsdom querySelector('${selectors[27]}')`, () => {
    parentNodeQuerySelectorRandom3('jsdom', selectors[27]);
  })
  .add(`patched-jsdom querySelector('${selectors[27]}')`, () => {
    parentNodeQuerySelectorRandom3('patched-jsdom', selectors[27]);
  })
  .add(`jsdom querySelector('${selectors[28]}')`, () => {
    parentNodeQuerySelectorRandom('jsdom', selectors[28], 'p');
  })
  .add(`patched-jsdom querySelector('${selectors[28]}')`, () => {
    parentNodeQuerySelectorRandom('patched-jsdom', selectors[28], 'p');
  })
  .add(`jsdom querySelectorAll('${selectors[19]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[19], 1000);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[19]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[19], 1000);
  })
  .add(`jsdom querySelectorAll('${selectors[0]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[0], 1000);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[0]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[0], 1000);
  })
  .add(`jsdom querySelectorAll('${selectors[3]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[3], 1000);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[3]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[3], 1000);
  })
  .add(`jsdom querySelectorAll('${selectors[4]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[4], 1000);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[4]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[4], 1000);
  })
  .add(`jsdom querySelectorAll('${selectors[9]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[9], 200);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[9]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[9], 200);
  })
  .add(`jsdom querySelectorAll('${selectors[10]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[10], 200);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[10]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[10], 200);
  })
  .add(`jsdom querySelectorAll('${selectors[15]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[15], 1000);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[15]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[15], 1000);
  })
  .add(`jsdom querySelectorAll('${selectors[17]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[17], 1000);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[17]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[17], 1000);
  })
  .add(`jsdom querySelectorAll('${selectors[27]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[27], 1000);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[27]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[27], 1000);
  })
  .add(`jsdom querySelectorAll('${selectors[28]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[28], 1000);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[28]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[28], 1000);
    /*
  }).add(`jsdom matches('${selectors[11]}')`, () => {
    elementMatches('jsdom', selectors[11], false);
  }).add(`patched-jsdom matches('${selectors[11]}')`, () => {
    elementMatches('patched-jsdom', selectors[11], false);
  }).add(`jsdom matches('${selectors[12]}')`, () => {
    elementMatches('jsdom', selectors[12], false);
  }).add(`patched-jsdom matches('${selectors[12]}')`, () => {
    elementMatches('patched-jsdom', selectors[12], false);
  }).add(`jsdom matches('${selectors[13]}')`, () => {
    elementMatches('jsdom', selectors[13], false);
  }).add(`patched-jsdom matches('${selectors[13]}')`, () => {
    elementMatches('patched-jsdom', selectors[13], false);
  }).add(`jsdom matches('${selectors[14]}')`, () => {
    elementMatches('jsdom', selectors[14], true);
  }).add(`patched-jsdom matches('${selectors[14]}')`, () => {
    elementMatches('patched-jsdom', selectors[14], true);
  }).add(`jsdom closest('${selectors[11]}')`, () => {
    elementClosest('jsdom', selectors[11], 'box9');
  }).add(`patched-jsdom closest('${selectors[11]}')`, () => {
    elementClosest('patched-jsdom', selectors[11], 'box9');
  }).add(`jsdom closest('${selectors[12]}')`, () => {
    elementClosest('jsdom', selectors[12], 'box9');
  }).add(`patched-jsdom closest('${selectors[12]}')`, () => {
    elementClosest('patched-jsdom', selectors[12], 'box9');
  }).add(`jsdom closest('${selectors[13]}')`, () => {
    elementClosest('jsdom', selectors[13], 'div9-9');
  }).add(`patched-jsdom closest('${selectors[13]}')`, () => {
    elementClosest('patched-jsdom', selectors[13], 'div9-9');
  }).add(`jsdom closest('${selectors[14]}')`, () => {
    elementClosest('jsdom', selectors[14], 'p9-9-9');
  }).add(`patched-jsdom closest('${selectors[14]}')`, () => {
    elementClosest('patched-jsdom', selectors[14], 'p9-9-9');
  }).add(`jsdom querySelector('${selectors[11]}')`, () => {
    parentNodeQuerySelector('jsdom', selectors[11], 'box1');
  }).add(`patched-jsdom querySelector('${selectors[11]}')`, () => {
    parentNodeQuerySelector('patched-jsdom', selectors[11], 'box1');
  }).add(`jsdom querySelector('${selectors[12]}')`, () => {
    parentNodeQuerySelector('jsdom', selectors[12], 'box1');
  }).add(`patched-jsdom querySelector('${selectors[12]}')`, () => {
    parentNodeQuerySelector('patched-jsdom', selectors[12], 'box1');
  }).add(`jsdom querySelector('${selectors[13]}')`, () => {
    parentNodeQuerySelector('jsdom', selectors[13], 'div0-0');
  }).add(`patched-jsdom querySelector('${selectors[13]}')`, () => {
    parentNodeQuerySelector('patched-jsdom', selectors[13], 'div0-0');
  }).add(`jsdom querySelector('${selectors[14]}')`, () => {
    parentNodeQuerySelector('jsdom', selectors[14], 'p0-0-0');
  }).add(`patched-jsdom querySelector('${selectors[14]}')`, () => {
    parentNodeQuerySelector('patched-jsdom', selectors[14], 'p0-0-0');
  */
  })
  .add(`jsdom querySelectorAll('${selectors[11]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[11], 9);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[11]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[11], 9);
  })
  .add(`jsdom querySelectorAll('${selectors[12]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[12], 9);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[12]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[12], 9);
  })
  .add(`jsdom querySelectorAll('${selectors[13]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[13], 100);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[13]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[13], 100);
  })
  .add(`jsdom querySelectorAll('${selectors[14]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[14], 1000);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[14]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[14], 1000);
  })
  .add(`jsdom querySelectorAll('${selectors[20]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[20], 1);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[20]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[20], 1);
  })
  .add(`jsdom querySelectorAll('${selectors[21]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[21], 5);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[21]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[21], 5);
  })
  .add(`jsdom querySelectorAll('${selectors[22]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[22], 1);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[22]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[22], 1);
  })
  .add(`jsdom querySelectorAll('${selectors[23]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[23], 5);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[23]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[23], 5);
  })
  .add(`jsdom querySelectorAll('${selectors[24]}')`, () => {
    parentNodeQuerySelectorAll('jsdom', selectors[24], 2115, true);
  })
  .add(`patched-jsdom querySelectorAll('${selectors[24]}')`, () => {
    parentNodeQuerySelectorAll('patched-jsdom', selectors[24], 2115, true);
  });

const hzMap = new Map();
bench.addEventListener('cycle', e => {
  const task = e.task;
  const str = task.name;
  const taskError = task.error || task.result?.error;
  if (taskError) {
    console.log(`* ${str} - Error: ${taskError.message}`);
    return;
  }
  if (!task.result) {
    console.log(`* ${str} - Error: No benchmark result generated.`);
    return;
  }
  const hz = task.result.throughput?.mean ?? 0;
  const meanMs = task.result.latency?.mean ?? 0;
  const rmeVal = task.result.throughput?.rme ?? 0;
  const samplesCount = task.result.throughput?.samplesCount ?? 0;
  const hzStr = hz.toLocaleString('en-US', { maximumFractionDigits: 0 });
  const rme = typeof rmeVal === 'number' ? rmeVal.toFixed(2) : 'N/A';
  const formattedStr = `${str} x ${hzStr} ops/sec \xB1${rme}% (${samplesCount} runs sampled)`;
  if (str.startsWith('patched-jsdom')) {
    const patchedHz = hz;
    const jsdomHz = hzMap.get('jsdom') ?? 0;
    const figures = meanMs > 0.001 ? 3 : 6;
    const elapsedTime = `patched-jsdom took ${meanMs.toFixed(figures)}msec.`;
    let jsdomMsg = '';
    if (jsdomHz > 0 && patchedHz > 0) {
      if (jsdomHz > patchedHz) {
        jsdomMsg = `jsdom is ${(jsdomHz / patchedHz).toFixed(1)} times faster than patched-jsdom.`;
      } else {
        jsdomMsg = `patched-jsdom is ${(patchedHz / jsdomHz).toFixed(1)} times faster than jsdom.`;
      }
    }
    hzMap.clear();
    console.log(`* ${formattedStr}`);
    console.log(`* ${jsdomMsg} ${elapsedTime}\n`);
  } else {
    const match = /^([a-z-]+)\s/.exec(str);
    const key = match ? match[1] : 'jsdom';
    hzMap.set(key, hz);
    console.log(`* ${formattedStr}`);
  }
});

await bench.run();
