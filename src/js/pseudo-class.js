/**
 * pseudo-class.js
 */

/* import */
import {
  matchCheckedPseudoClass,
  matchLinkPseudoClass,
  matchOpenPseudoClass,
  matchPlaceholderShownPseudoClass,
  matchRangePseudoClass,
  matchReadOnlyPseudoClass,
  matchRequiredPseudoClass
} from './matcher.js';
import { generateCSS, unescapeSelector, walkAST } from './parser.js';
import {
  canUseFastClassSearch,
  canUseFastIdSearch,
  canUseFastTagSearch,
  findBestSeed,
  generateException,
  getAutoDirectionality,
  getFormOwner,
  getTargetElement,
  getType,
  isBarredFromConstraintValidation,
  isCustomElement,
  isFocusVisible,
  isFocusableArea,
  isInDisabledFieldset,
  populateHasAllowlist,
  traverseNode
} from './utility.js';

/* constants */
import {
  CDATA_SECTION_NODE,
  CLASS_SELECTOR,
  COMBINATOR,
  DIR_NEXT,
  DIR_PREV,
  DOCUMENT_FRAGMENT_NODE,
  DOCUMENT_NODE,
  ELEMENT_NODE,
  FORM_PARTS,
  HEX,
  ID_SELECTOR,
  INPUT_CHECK,
  INPUT_DATE,
  INPUT_EDIT,
  INPUT_TEXT,
  KEYS_LOGICAL,
  LANG_ALPHA_NUM,
  LANG_PART,
  LANG_PART_SKIP,
  NOT_SUPPORTED_ERR,
  NS_HTML,
  PS_CLASS_SELECTOR,
  SHOW_ALL,
  SHOW_ELEMENT,
  STRING,
  SYNTAX_ERR,
  TEXT_NODE,
  TYPE_SELECTOR
} from './constant.js';
const KEYS_FORM_PS_VALID = new Set(FORM_PARTS);
const KEYS_INPUT_CHECK = new Set(INPUT_CHECK);
const KEYS_INPUT_LENGTH = new Set(INPUT_TEXT);
const KEYS_INPUT_PLACEHOLDER = new Set([...INPUT_TEXT, 'number']);
const KEYS_INPUT_RANGE = new Set([...INPUT_DATE, 'number', 'range']);
const KEYS_INPUT_REQUIRED = new Set([...INPUT_CHECK, ...INPUT_EDIT, 'file']);
const KEYS_INPUT_RESET = new Set(['button', 'reset']);
const KEYS_INPUT_SUBMIT = new Set(['image', 'submit']);
const KEYS_FORM_PS_DISABLED = new Set([
  ...FORM_PARTS,
  'fieldset',
  'optgroup',
  'option'
]);
const KEYS_PS_NTH_OF_TYPE = new Set([
  'first-of-type',
  'last-of-type',
  'only-of-type'
]);

/* regexp */
const REG_LANG_VALID = new RegExp(
  `^(?:\\*-)?${LANG_ALPHA_NUM}${LANG_PART}$`,
  'i'
);
const REG_IS_XHTML = /^(?:application\/xhtml\+x|text\/ht)ml$/;
const REG_IS_XML =
  /^(?:application\/(?:[\w\-.]+\+)?|image\/[\w\-.]+\+|text\/)xml$/;
const XML_NS = 'http://www.w3.org/XML/1998/namespace';

/**
 * PseudoClassEvaluator
 * Handles the evaluation of CSS pseudo-classes.
 */
export class PseudoClassEvaluator {
  /* private fields */
  #evaluator;
  #anbCache;
  #astCache = new WeakMap();
  #documentURL;
  #focusWithinCache;
  #lastFocusVisible;
  #nthIndexCache;
  #psDefaultCache;
  #psDirCache;
  #psDisabledCache;
  #psHasFilterCache;
  #psIndeterminateCache;
  #psLangCache;
  #psValidCache;
  #setPool = [];
  #setPoolIndex = 0;
  #targetElement;

  /**
   * @param {import('./evaluator.js').Evaluator} evaluator - The Evaluator instance.
   */
  constructor(evaluator) {
    this.#evaluator = evaluator;
  }

  /**
   * Clears cached evaluation results.
   * @param {boolean} [all] - If true, clears all cached results.
   * @returns {void}
   */
  clearResults(all = false) {
    this.#anbCache = null;
    this.#focusWithinCache = null;
    this.#psDefaultCache = null;
    this.#psDirCache = null;
    this.#psDisabledCache = null;
    this.#psHasFilterCache = null;
    this.#psIndeterminateCache = null;
    this.#psLangCache = null;
    this.#psValidCache = null;
  }

  /**
   * Resets the evaluator state.
   * @returns {void}
   */
  reset() {
    this.#documentURL = null;
    this.#nthIndexCache = null;
    this.#setPool = [];
    this.#setPoolIndex = 0;
    this.#targetElement = undefined;
  }

  /**
   * Matches a pseudo-class selector.
   * @see https://html.spec.whatwg.org/_pseudo-classes
   * @param {import('css-tree').CssNode} ast - The AST.
   * @param {Element} node - The Element node.
   * @param {import('../index.js').FindOptions} [opt] - Options.
   * @returns {boolean} True if matches, otherwise false.
   */
  matchPseudoClassSelector(ast, node, opt = {}) {
    const { children: astChildren, name: astName } = ast;
    const { localName, parentNode } = node;
    const { forgive, warn = this.#evaluator.warn } = opt;
    if (Array.isArray(astChildren)) {
      // :has(), :is(), :not(), :where()
      if (KEYS_LOGICAL.has(astName)) {
        return this.#evaluateLogicalPseudo(ast, node, opt);
      }
      return this.#evaluatePseudoClassFunc(ast, node, opt);
    }
    if (KEYS_PS_NTH_OF_TYPE.has(astName)) {
      if (!parentNode) {
        return node === this.#evaluator.root;
      }
      const { localName, namespaceURI } = node;
      let hasPrev = false;
      let hasNext = false;
      let current = node.previousElementSibling;
      while (current) {
        if (
          current.localName === localName &&
          current.namespaceURI === namespaceURI
        ) {
          hasPrev = true;
          break;
        }
        current = current.previousElementSibling;
      }
      if (astName !== 'first-of-type') {
        current = node.nextElementSibling;
        while (current) {
          if (
            current.localName === localName &&
            current.namespaceURI === namespaceURI
          ) {
            hasNext = true;
            break;
          }
          current = current.nextElementSibling;
        }
      }
      switch (astName) {
        case 'first-of-type': {
          return !hasPrev;
        }
        case 'last-of-type': {
          return !hasNext;
        }
        case 'only-of-type':
        default: {
          return !hasPrev && !hasNext;
        }
      }
    }
    switch (astName) {
      case 'any-link':
      case 'link': {
        return matchLinkPseudoClass(node);
      }
      case 'checked': {
        return matchCheckedPseudoClass(node);
      }
      case 'defined': {
        if (node.hasAttribute('is') || localName.includes('-')) {
          return isCustomElement(node, { window: this.#evaluator.window });
        }
        return (
          node instanceof this.#evaluator.window.HTMLElement ||
          node instanceof this.#evaluator.window.SVGElement
        );
      }
      case 'first-child':
      case 'last-child':
      case 'only-child': {
        if (!parentNode) {
          return node === this.#evaluator.root;
        }
        if (astName === 'first-child') {
          return node === parentNode.firstElementChild;
        }
        if (astName === 'last-child') {
          return node === parentNode.lastElementChild;
        }
        return (
          node === parentNode.firstElementChild &&
          node === parentNode.lastElementChild
        );
      }
      case 'in-range':
      case 'out-of-range': {
        return matchRangePseudoClass(astName, node, KEYS_INPUT_RANGE);
      }
      case 'open': {
        // <select> and <input type="color"> are not supported.
        return matchOpenPseudoClass(node);
      }
      case 'optional':
      case 'required': {
        return matchRequiredPseudoClass(astName, node, KEYS_INPUT_REQUIRED);
      }
      case 'placeholder-shown': {
        return matchPlaceholderShownPseudoClass(node, KEYS_INPUT_PLACEHOLDER);
      }
      case 'read-only':
      case 'read-write': {
        return matchReadOnlyPseudoClass(astName, node);
      }
      case 'root': {
        return node === this.#evaluator.document.documentElement;
      }
      case 'scope': {
        if (this.#evaluator.node.nodeType === ELEMENT_NODE) {
          return !this.#evaluator.shadow && node === this.#evaluator.node;
        }
        return node === this.#evaluator.document.documentElement;
      }
      // Handled by private methods.
      case 'active': {
        return this.#matchActivePseudoClass(node);
      }
      case 'default': {
        return this.#matchDefaultPseudoClass(node);
      }
      case 'disabled':
      case 'enabled': {
        return this.#matchDisabledPseudoClass(astName, node);
      }
      case 'empty': {
        return this.#matchEmptyPseudoClass(node);
      }
      case 'focus': {
        return this.#matchFocusPseudoClass(node);
      }
      case 'focus-visible': {
        return this.#matchFocusVisiblePseudoClass(node);
      }
      case 'focus-within': {
        return this.#matchFocusWithinPseudoClass(node);
      }
      case 'hover': {
        return this.#matchHoverPseudoClass(node);
      }
      case 'indeterminate': {
        return this.#matchIndeterminatePseudoClass(node);
      }
      case 'invalid':
      case 'valid': {
        return this.#matchValidityPseudoClass(astName, node);
      }
      case 'local-link': {
        return this.#matchLocalLinkPseudoClass(node);
      }
      case 'target': {
        if (this.#targetElement === undefined) {
          this.#targetElement = getTargetElement(this.#evaluator.document);
        }
        return node === this.#targetElement;
      }
      // No-op pseudo-classes.
      case 'host': {
        break;
      }
      case 'popover-open': {
        // FIXME: Not implemented in jsdom
        // @see https://github.com/jsdom/jsdom/issues/3721
        // return node.popover && isVisible(node);
        break;
      }
      case 'visited': {
        // Prevent fingerprinting.
        break;
      }
      // Legacy pseudo-elements.
      case 'after':
      case 'before':
      case 'first-letter':
      case 'first-line': {
        if (warn) {
          this.#evaluator.onError(
            generateException(
              `Unsupported pseudo-element ::${astName}`,
              NOT_SUPPORTED_ERR,
              this.#evaluator.window
            )
          );
        }
        break;
      }
      // Not supported.
      case 'autofill':
      case 'blank':
      case 'buffering':
      case 'current':
      case 'fullscreen':
      case 'future':
      case 'has-slotted':
      case 'heading':
      case 'modal':
      case 'muted':
      case 'past':
      case 'paused':
      case 'picture-in-picture':
      case 'playing':
      case 'seeking':
      case 'stalled':
      case 'user-invalid':
      case 'user-valid':
      case 'volume-locked':
      case '-webkit-autofill': {
        if (warn) {
          this.#evaluator.onError(
            generateException(
              `Unsupported pseudo-class :${astName}`,
              NOT_SUPPORTED_ERR,
              this.#evaluator.window
            )
          );
        }
        break;
      }
      default: {
        if (astName.startsWith('-webkit-')) {
          if (warn) {
            this.#evaluator.onError(
              generateException(
                `Unsupported pseudo-class :${astName}`,
                NOT_SUPPORTED_ERR,
                this.#evaluator.window
              )
            );
          }
        } else if (!forgive) {
          this.#evaluator.onError(
            generateException(
              `Unknown pseudo-class :${astName}`,
              SYNTAX_ERR,
              this.#evaluator.window
            )
          );
        }
      }
    }
    return false;
  }

  /**
   * Evaluates logical pseudo-class selector.
   * @private
   * @param {import('css-tree').CssNode} ast - The AST.
   * @param {Element} node - The Element node.
   * @param {import('../index.js').FindOptions} opt - Options.
   * @returns {boolean} True if matches, otherwise false.
   */
  #evaluateLogicalPseudo(ast, node, opt) {
    const { children: astChildren, name: astName } = ast;
    if (!astChildren.length && astName !== 'is' && astName !== 'where') {
      const css = generateCSS(ast);
      this.#evaluator.onError(
        generateException(
          `Invalid selector ${css}`,
          SYNTAX_ERR,
          this.#evaluator.window
        )
      );
      return false;
    }
    const cachedAstData = this.#astCache.get(ast);
    if (cachedAstData) {
      return this.#matchLogicalPseudoFunc(cachedAstData, node, opt);
    }
    const { branches } = walkAST(ast);
    if (astName === 'has') {
      const astData = { astName, branches };
      this.#astCache.set(ast, astData);
      return this.#matchLogicalPseudoFunc(astData, node, opt);
    }
    let isInvalidShadow = false;
    const twigBranches = [];
    const l = branches.length;
    for (let i = 0; i < l; i++) {
      const leaves = branches[i];
      const leavesLen = leaves.length;
      if (!isInvalidShadow && astName !== 'has') {
        if (leavesLen > 1) {
          isInvalidShadow = true;
        } else if (astName === 'not') {
          const [{ type: childAstType }] = leaves;
          if (childAstType !== PS_CLASS_SELECTOR) {
            isInvalidShadow = true;
          }
        }
      }
      twigBranches.push(this.#createTwigBranch(leaves));
    }
    const astData = { astName, isInvalidShadow, twigBranches };
    this.#astCache.set(ast, astData);
    return this.#matchLogicalPseudoFunc(astData, node, opt);
  }

  /**
   * Splits the leaves of a complex selector into twigs at each combinator.
   * @private
   * @param {Array<import('css-tree').CssNode>} leaves - The AST leaves.
   * @returns {Array<object>} The twig branch.
   */
  #createTwigBranch(leaves) {
    const branch = [];
    const leavesSet = new Set();
    const l = leaves.length;
    for (let i = 0; i < l; i++) {
      const item = leaves[i];
      if (item.type === COMBINATOR) {
        branch.push({ combo: item, leaves: [...leavesSet] });
        leavesSet.clear();
      } else {
        leavesSet.add(item);
      }
      if (i === l - 1) {
        branch.push({ combo: null, leaves: [...leavesSet] });
        leavesSet.clear();
      }
    }
    return branch;
  }

  /**
   * Evaluates pseudo-class function.
   * @private
   * @see https://html.spec.whatwg.org/_pseudo-classes
   * @param {import('css-tree').CssNode} ast - The AST.
   * @param {Element} node - The Element node.
   * @param {import('../index.js').FindOptions} [opt] - Options.
   * @returns {boolean} True if matches, otherwise false.
   */
  #evaluatePseudoClassFunc(ast, node, opt = {}) {
    const { children: astChildren, name: astName } = ast;
    const { forgive, warn = this.#evaluator.warn } = opt;
    if (/^nth-(?:last-)?(?:child|of-type)$/.test(astName)) {
      if (astChildren.length !== 1) {
        const css = generateCSS(ast);
        this.#evaluator.onError(
          generateException(
            `Invalid selector ${css}`,
            SYNTAX_ERR,
            this.#evaluator.window
          )
        );
        return false;
      }
      const [branch] = astChildren;
      return this.#matchAnPlusB(branch, node, astName, opt);
    }
    switch (astName) {
      case 'dir': {
        if (astChildren.length !== 1) {
          const css = generateCSS(ast);
          this.#evaluator.onError(
            generateException(
              `Invalid selector ${css}`,
              SYNTAX_ERR,
              this.#evaluator.window
            )
          );
          return false;
        }
        const [astChild] = astChildren;
        return this.#matchDirectionPseudoClass(astChild, node);
      }
      case 'lang': {
        if (!astChildren.length) {
          const css = generateCSS(ast);
          this.#evaluator.onError(
            generateException(
              `Invalid selector ${css}`,
              SYNTAX_ERR,
              this.#evaluator.window
            )
          );
          return false;
        }
        for (const astChild of astChildren) {
          if (this.#matchLanguagePseudoClass(astChild, node)) {
            return true;
          }
        }
        return false;
      }
      case 'state': {
        if (isCustomElement(node, { window: this.#evaluator.window })) {
          const [{ value: stateValue }] = astChildren;
          if (stateValue) {
            if (node[stateValue]) {
              return true;
            }
            for (const i in node) {
              const prop = node[i];
              if (prop instanceof this.#evaluator.window.ElementInternals) {
                if (prop?.states?.has(stateValue)) {
                  return true;
                }
                break;
              }
            }
          }
        }
        break;
      }
      // Ignore :host() and :host-context().
      case 'host':
      case 'host-context': {
        break;
      }
      // Not supported.
      case 'current':
      case 'heading':
      case 'nth-col':
      case 'nth-last-col': {
        if (warn) {
          this.#evaluator.onError(
            generateException(
              `Unsupported pseudo-class :${astName}()`,
              NOT_SUPPORTED_ERR,
              this.#evaluator.window
            )
          );
        }
        break;
      }
      // Deprecated in CSS Selectors 3.
      case 'contains': {
        if (warn) {
          this.#evaluator.onError(
            generateException(
              `Unknown pseudo-class :${astName}()`,
              NOT_SUPPORTED_ERR,
              this.#evaluator.window
            )
          );
        }
        break;
      }
      default: {
        if (!forgive) {
          this.#evaluator.onError(
            generateException(
              `Unknown pseudo-class :${astName}()`,
              SYNTAX_ERR,
              this.#evaluator.window
            )
          );
        }
      }
    }
    return false;
  }

  /**
   * Matches the :dir() pseudo-class against an element's directionality.
   * @private
   * @param {import('css-tree').CssNode} ast - The AST object for the pseudo-class.
   * @param {Element} node - The element node to match against.
   * @returns {boolean} - True if matches, otherwise false.
   */
  #matchDirectionPseudoClass(ast, node) {
    const { name } = ast;
    if (!name) {
      const type = name === '' ? '(empty String)' : getType(name);
      throw new TypeError(`Unexpected ast type ${type}`);
    }
    const dir = this.#getDirectionality(node);
    return name.toLowerCase() === dir;
  }

  /**
   * Gets directionality of a node with instance caching.
   * @private
   * @see https://html.spec.whatwg.org/multipage/dom.html#the-directionality
   * @param {Element} node - The Element node.
   * @returns {string|null} - 'ltr', 'rtl', or null.
   */
  #getDirectionality(node) {
    if (!this.#psDirCache) {
      this.#psDirCache = new WeakMap();
    }
    if (this.#psDirCache.has(node)) {
      return this.#psDirCache.get(node);
    }
    const { dir, localName, parentNode } = node;
    let result;
    if (dir === 'ltr' || dir === 'rtl') {
      result = dir;
    } else if (dir === 'auto' || localName === 'bdi') {
      result = getAutoDirectionality(node, host =>
        this.#getDirectionality(host)
      );
    } else if (localName !== 'input' || node.type !== 'tel') {
      // For the top nodes of a shadow tree, it is the shadow host that counts.
      // Other nodes, e.g. links, can have a host property of their own.
      const host =
        parentNode?.nodeType === DOCUMENT_FRAGMENT_NODE && parentNode.host;
      const parent = host || parentNode;
      if (parent) {
        result = this.#getDirectionality(parent);
      }
    }
    result ??= 'ltr';
    this.#psDirCache.set(node, result);
    return result;
  }

  /**
   * Matches the :lang() pseudo-class against an element's language attribute.
   * @private
   * @param {import('css-tree').CssNode} ast - The AST object for the pseudo-class child.
   * @param {Element} node - The element node to match against.
   * @returns {boolean} True if matches, otherwise false.
   */
  #matchLanguagePseudoClass(ast, node) {
    const elementLang = this.#getLanguageAttribute(node);
    if (elementLang === null) {
      return false;
    }
    let meta = this.#astCache.get(ast);
    if (meta === undefined) {
      meta = {};
      this.#astCache.set(ast, meta);
    }
    if (meta.langRegex !== undefined) {
      if (meta.langPattern === '*') {
        return elementLang !== '';
      }
      if (meta.langRegex === null) {
        return false;
      }
      return meta.langRegex.test(elementLang);
    }
    const { name, type, value } = ast;
    const langPattern =
      type === STRING && value !== undefined ? value : unescapeSelector(name);
    meta.langPattern = langPattern;
    if (typeof langPattern !== 'string') {
      meta.langRegex = null;
      return false;
    }
    if (langPattern === '*') {
      meta.langRegex = null;
      return elementLang !== '';
    }
    if (!REG_LANG_VALID.test(langPattern)) {
      meta.langRegex = null;
      return false;
    }
    const parts = langPattern.split('-');
    const regexStr = parts
      .map((part, index) => {
        const core = part === '*' ? LANG_ALPHA_NUM : part;
        const skip = index === parts.length - 1 ? LANG_PART : LANG_PART_SKIP;
        return (index === 0 ? core : `-${core}`) + skip;
      })
      .join('');
    const matcherRegex = new RegExp(`^${regexStr}$`, 'i');
    meta.langRegex = matcherRegex;
    return matcherRegex.test(elementLang);
  }

  /**
   * Gets language attribute of a node with instance caching.
   * @private
   * @param {Element} node - The Element node.
   * @returns {string|null} Language attribute value.
   */
  #getLanguageAttribute(node) {
    if (!this.#psLangCache) {
      this.#psLangCache = new WeakMap();
    }
    if (this.#psLangCache.has(node)) {
      return this.#psLangCache.get(node);
    }
    const { contentType } = node.ownerDocument;
    const isHtml = REG_IS_XHTML.test(contentType);
    const isXml = REG_IS_XML.test(contentType);
    let isShadow = false;
    let result;
    const visited = [];
    let current = node;
    while (current) {
      if (current.nodeType === ELEMENT_NODE && this.#psLangCache.has(current)) {
        result = this.#psLangCache.get(current);
        break;
      }
      if (current.nodeType === ELEMENT_NODE) {
        visited.push(current);
      }
      switch (current.nodeType) {
        case ELEMENT_NODE: {
          if (isHtml && current.hasAttribute('lang')) {
            result = current.getAttribute('lang');
          } else if (isXml) {
            if (current.hasAttributeNS(XML_NS, 'lang')) {
              result = current.getAttributeNS(XML_NS, 'lang');
            } else if (current.hasAttribute('xml:lang')) {
              result = current.getAttribute('xml:lang');
            }
          }
          break;
        }
        case DOCUMENT_FRAGMENT_NODE: {
          if (current.host) {
            isShadow = true;
          }
          break;
        }
        case DOCUMENT_NODE:
        default: {
          result = null;
        }
      }
      if (result !== undefined) {
        break;
      }
      if (isShadow) {
        current = current.host;
        isShadow = false;
      } else if (current.parentNode) {
        current = current.parentNode;
      } else {
        break;
      }
    }
    if (result === undefined) {
      result = null;
    }
    for (const visitedNode of visited) {
      this.#psLangCache.set(visitedNode, result);
    }
    return result;
  }

  /**
   * Evaluates the :active pseudo-class.
   * @private
   * @param {Element} node - The Element node.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchActivePseudoClass(node) {
    const { buttons, target, type } =
      this.#evaluator.eventHandler.currentEvent ?? {};
    return (
      type === 'mousedown' &&
      (buttons & 1) === 1 &&
      target?.nodeType === ELEMENT_NODE &&
      node.contains(target)
    );
  }

  /**
   * Evaluates the :default pseudo-class.
   * @private
   * @param {Element} node - The Element node.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchDefaultPseudoClass(node) {
    const { localName } = node;
    if (localName === 'option' && node.namespaceURI === NS_HTML) {
      return node.hasAttribute('selected');
    }
    const { type } = node;
    if (
      localName === 'input' &&
      node.namespaceURI === NS_HTML &&
      KEYS_INPUT_CHECK.has(type)
    ) {
      return node.hasAttribute('checked');
    }
    if (
      (localName === 'button' && !KEYS_INPUT_RESET.has(type)) ||
      (localName === 'input' && KEYS_INPUT_SUBMIT.has(type))
    ) {
      const form = getFormOwner(node);
      if (form) {
        if (!this.#psDefaultCache) {
          this.#psDefaultCache = new WeakMap();
        }
        let defaultSubmit = this.#psDefaultCache.get(form);
        if (defaultSubmit === undefined) {
          defaultSubmit = null;
          // A button anywhere in the tree can join the form with the form
          // attribute, so walk the whole tree when the form has an id.
          const root = form.id && form.isConnected ? form.getRootNode() : form;
          const walker = this.#evaluator.createTreeWalker(root, {
            force: true
          });
          let refNode = traverseNode(root, walker);
          refNode = walker.firstChild();
          while (refNode) {
            const nodeName = refNode.localName;
            let m;
            if (nodeName === 'button' && refNode.namespaceURI === NS_HTML) {
              m = !KEYS_INPUT_RESET.has(refNode.type);
            } else if (
              nodeName === 'input' &&
              refNode.namespaceURI === NS_HTML
            ) {
              m = KEYS_INPUT_SUBMIT.has(refNode.type);
            }
            if (m && getFormOwner(refNode) === form) {
              defaultSubmit = refNode;
              break;
            }
            refNode = walker.nextNode();
          }
          this.#psDefaultCache.set(form, defaultSubmit);
        }
        return defaultSubmit === node;
      }
    }
    return false;
  }

  /**
   * Gets the nearest ancestor select of an option or optgroup element.
   * @private
   * @see https://html.spec.whatwg.org/multipage/form-elements.html#option-element-nearest-ancestor-select
   * @param {Element} node - The Element node.
   * @returns {Element|null} The select element, or null.
   */
  #getNearestAncestorSelect(node) {
    // The standard does not count the node itself, but browsers do.
    let inOptgroup = node.localName === 'optgroup';
    let parent = node.parentNode;
    while (parent) {
      if (parent.namespaceURI === NS_HTML) {
        switch (parent.localName) {
          case 'select': {
            return parent;
          }
          case 'optgroup': {
            if (inOptgroup) {
              return null;
            }
            inOptgroup = true;
            break;
          }
          case 'datalist':
          case 'hr':
          case 'option':
          case 'selectedcontent': {
            return null;
          }
          default:
        }
      }
      parent = parent.parentNode;
    }
    return null;
  }

  /**
   * Evaluates the :disabled and :enabled pseudo-classes with tree-caching.
   * @private
   * @param {string} astName - The pseudo-class name ('disabled' or 'enabled').
   * @param {Element} node - The Element node.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchDisabledPseudoClass(astName, node) {
    const { localName, parentNode } = node;
    if (
      !KEYS_FORM_PS_DISABLED.has(localName) &&
      !isCustomElement(node, {
        formAssociated: true,
        window: this.#evaluator.window
      })
    ) {
      return false;
    }
    if (node.namespaceURI !== NS_HTML) {
      return false;
    }
    if (node.disabled || node.hasAttribute('disabled')) {
      return astName === 'disabled';
    }
    if (!this.#psDisabledCache) {
      this.#psDisabledCache = new WeakMap();
    }
    let isDisabled = this.#psDisabledCache.get(node);
    if (isDisabled !== undefined) {
      if (astName === 'disabled') {
        return isDisabled;
      }
      return !isDisabled;
    }
    isDisabled = false;
    if (localName === 'option') {
      if (
        parentNode &&
        parentNode.localName === 'optgroup' &&
        parentNode.namespaceURI === NS_HTML &&
        (parentNode.disabled || parentNode.hasAttribute('disabled'))
      ) {
        isDisabled = true;
      }
    }
    if (!isDisabled) {
      if (localName === 'option' || localName === 'optgroup') {
        const select = this.#getNearestAncestorSelect(node);
        isDisabled =
          !!select && this.#matchDisabledPseudoClass('disabled', select);
      } else {
        isDisabled = isInDisabledFieldset(node);
      }
    }
    if (isDisabled) {
      this.#psDisabledCache.set(node, isDisabled);
    }
    if (astName === 'disabled') {
      return isDisabled;
    }
    return !isDisabled;
  }

  /**
   * Evaluates the :empty pseudo-class.
   * @private
   * @see https://drafts.csswg.org/selectors-4/#the-empty-pseudo
   * @param {Element} node - The Element node.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchEmptyPseudoClass(node) {
    if (!node.hasChildNodes()) {
      return true;
    }
    const walker = this.#evaluator.createTreeWalker(node, {
      force: true,
      whatToShow: SHOW_ALL
    });
    let refNode = walker.firstChild();
    while (refNode) {
      const { data, nodeType } = refNode;
      // Text without data does not count.
      if (
        nodeType === ELEMENT_NODE ||
        ((nodeType === TEXT_NODE || nodeType === CDATA_SECTION_NODE) && data)
      ) {
        return false;
      }
      refNode = walker.nextSibling();
    }
    return true;
  }

  /**
   * Evaluates the :focus pseudo-class.
   * @private
   * @param {Element} node - The Element node.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchFocusPseudoClass(node) {
    const { activeElement } = this.#evaluator.document;
    if (!activeElement) {
      return false;
    }
    let active = activeElement;
    while (active) {
      if (node === active) {
        if (active.shadowRoot && active.shadowRoot.activeElement) {
          return true;
        }
        return isFocusableArea(node);
      }
      if (active.shadowRoot && active.shadowRoot.activeElement) {
        active = active.shadowRoot.activeElement;
      } else {
        break;
      }
    }
    return false;
  }

  /**
   * Evaluates the :focus-visible pseudo-class.
   * @private
   * @param {Element} node - The Element node.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchFocusVisiblePseudoClass(node) {
    if (
      node === this.#evaluator.document.activeElement &&
      isFocusableArea(node)
    ) {
      let bool = false;
      if (isFocusVisible(node)) {
        bool = true;
      } else if (this.#evaluator.eventHandler.currentFocus) {
        const { relatedTarget, target: focusTarget } =
          this.#evaluator.eventHandler.currentFocus;
        if (focusTarget === node) {
          if (isFocusVisible(relatedTarget)) {
            bool = true;
          } else if (this.#evaluator.eventHandler.currentEvent) {
            const { altKey, ctrlKey, key, metaKey, target, type } =
              this.#evaluator.eventHandler.currentEvent;
            if (key === 'Tab') {
              if (
                (type === 'keydown' && target !== node) ||
                (type === 'keyup' && target === node)
              ) {
                if (target === focusTarget) {
                  if (
                    !this.#lastFocusVisible ||
                    (target === this.#lastFocusVisible &&
                      relatedTarget === null)
                  ) {
                    bool = true;
                  }
                } else {
                  bool = true;
                }
              }
            } else if (target === relatedTarget) {
              if (
                !this.#lastFocusVisible ||
                focusTarget === this.#lastFocusVisible
              ) {
                bool = true;
              }
            } else if (key) {
              if (
                (type === 'keydown' || type === 'keyup') &&
                !altKey &&
                !ctrlKey &&
                !metaKey &&
                target === node
              ) {
                bool = true;
              }
            }
          } else if (
            relatedTarget === null ||
            relatedTarget === this.#lastFocusVisible
          ) {
            bool = true;
          }
        }
      }
      if (bool) {
        this.#lastFocusVisible = node;
        return bool;
      }
      if (this.#lastFocusVisible === node) {
        this.#lastFocusVisible = null;
      }
    }
    return false;
  }

  /**
   * Evaluates the :focus-within pseudo-class.
   * @private
   * @param {Element} node - The Element node.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchFocusWithinPseudoClass(node) {
    if (!this.#focusWithinCache) {
      this.#focusWithinCache = new Set();
      let currentFocus = this.#evaluator.document.activeElement;
      while (currentFocus?.shadowRoot?.activeElement) {
        currentFocus = currentFocus.shadowRoot.activeElement;
      }
      if (currentFocus && isFocusableArea(currentFocus)) {
        while (currentFocus) {
          this.#focusWithinCache.add(currentFocus);
          if (currentFocus.parentNode) {
            currentFocus = currentFocus.parentNode;
          } else if (
            currentFocus.nodeType === DOCUMENT_FRAGMENT_NODE &&
            currentFocus.host
          ) {
            currentFocus = currentFocus.host;
          } else {
            break;
          }
        }
      }
    }
    return this.#focusWithinCache.has(node);
  }

  /**
   * Evaluates the :hover pseudo-class.
   * @private
   * @param {Element} node - The Element node.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchHoverPseudoClass(node) {
    const { target, type } = this.#evaluator.eventHandler.currentEvent ?? {};
    return (
      /^(?:click|mouse(?:down|over|up))$/.test(type) &&
      target?.nodeType === ELEMENT_NODE &&
      node.contains(target)
    );
  }

  /**
   * Checks if the radio button group of a radio button has a checked member.
   * @private
   * @see https://html.spec.whatwg.org/multipage/input.html#radio-button-group
   * @param {Element} node - The input element in the Radio Button state.
   * @returns {boolean} True if a member of the group is checked.
   */
  #hasCheckedRadioInGroup(node) {
    if (node.checked) {
      return true;
    }
    const name = node.getAttribute('name');
    if (!name) {
      return false;
    }
    const owner = getFormOwner(node);
    const key = owner ?? node.getRootNode();
    if (!this.#psIndeterminateCache) {
      this.#psIndeterminateCache = new WeakMap();
    }
    let names = this.#psIndeterminateCache.get(key);
    if (!names) {
      names = new Map();
      this.#psIndeterminateCache.set(key, names);
    }
    let checked = names.get(name);
    if (checked === undefined) {
      const isCheckedMember = item =>
        item.checked &&
        item.localName === 'input' &&
        item.namespaceURI === NS_HTML &&
        item.type === 'radio' &&
        item.getAttribute('name') === name &&
        getFormOwner(item) === owner;
      checked = false;
      // The elements of a connected form include the controls elsewhere that
      // refer to it through the form attribute.
      if (owner?.isConnected) {
        for (const control of owner.elements) {
          if (isCheckedMember(control)) {
            checked = true;
            break;
          }
        }
      } else {
        const walker = node.ownerDocument.createTreeWalker(key, SHOW_ELEMENT);
        let refNode = walker.currentNode;
        while (refNode) {
          if (isCheckedMember(refNode)) {
            checked = true;
            break;
          }
          refNode = walker.nextNode();
        }
      }
      names.set(name, checked);
    }
    return checked;
  }

  /**
   * Evaluates the :indeterminate pseudo-class.
   * @private
   * @param {Element} node - The Element node.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchIndeterminatePseudoClass(node) {
    const { localName } = node;
    if (localName === 'progress' && node.namespaceURI === NS_HTML) {
      return !node.hasAttribute('value');
    }
    if (localName === 'input' && node.type === 'checkbox') {
      return node.indeterminate;
    }
    if (localName === 'input' && node.type === 'radio') {
      return !this.#hasCheckedRadioInGroup(node);
    }
    return false;
  }

  /**
   * Evaluates the :local-link pseudo-class.
   * @private
   * @param {Element} node - The Element node.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchLocalLinkPseudoClass(node) {
    if (matchLinkPseudoClass(node)) {
      if (!this.#documentURL) {
        this.#documentURL = new URL(this.#evaluator.document.URL);
      }
      const { href, origin, pathname } = this.#documentURL;
      const attrURL = new URL(node.getAttribute('href'), href);
      return attrURL.origin === origin && attrURL.pathname === pathname;
    }
    return false;
  }

  /**
   * Checks if a form part satisfies its constraints.
   * The DOM does not tell a user edit from a script change, so maxlength and
   * minlength are rechecked only where they apply and only for a value that
   * differs from the default value.
   * @private
   * @param {Element} node - The Element node.
   * @returns {boolean} True if the node satisfies its constraints.
   */
  #satisfiesConstraints(node) {
    const { valid } = node.validity;
    const { localName, maxLength, minLength } = node;
    if (
      !valid ||
      (maxLength < 0 && minLength < 0) ||
      (localName !== 'textarea' &&
        !(localName === 'input' && KEYS_INPUT_LENGTH.has(node.type)))
    ) {
      return valid;
    }
    const { value } = node;
    if (value === node.defaultValue) {
      return true;
    }
    const { length } = value;
    return !(
      (maxLength >= 0 && length > maxLength) ||
      (minLength >= 0 && length > 0 && length < minLength)
    );
  }

  /**
   * Checks if a node leaves its form or fieldset valid: it is not a candidate
   * for constraint validation, or it satisfies its constraints.
   * @private
   * @param {Element} node - The Element node.
   * @returns {boolean} True if the node leaves its form or fieldset valid.
   */
  #isValidCandidate(node) {
    return (
      !KEYS_FORM_PS_VALID.has(node.localName) ||
      node.namespaceURI !== NS_HTML ||
      this.#satisfiesConstraints(node) ||
      isBarredFromConstraintValidation(node)
    );
  }

  /**
   * Evaluates the :valid and :invalid pseudo-classes.
   * @private
   * @param {string} astName - The name of the pseudo-class.
   * @param {Element} node - The Element node.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchValidityPseudoClass(astName, node) {
    const { localName } = node;
    if (KEYS_FORM_PS_VALID.has(localName) && node.namespaceURI === NS_HTML) {
      const valid = this.#satisfiesConstraints(node);
      const matched = astName === 'invalid' ? !valid : valid;
      return matched && !isBarredFromConstraintValidation(node);
    }
    if (
      (localName === 'form' || localName === 'fieldset') &&
      node.namespaceURI === NS_HTML
    ) {
      if (!this.#psValidCache) {
        this.#psValidCache = new WeakMap();
      }
      let valid = this.#psValidCache.get(node);
      if (valid === undefined) {
        const isForm = localName === 'form';
        const walker = this.#evaluator.createTreeWalker(node, { force: true });
        let refNode = traverseNode(node, walker);
        refNode = walker.firstChild();
        valid = true;
        while (refNode) {
          // A descendant of a form can be owned by another form.
          if (
            !this.#isValidCandidate(refNode) &&
            (!isForm || getFormOwner(refNode) === node)
          ) {
            valid = false;
            break;
          }
          refNode = walker.nextNode();
        }
        // A connected form also owns the controls elsewhere that refer to it
        // through the form attribute.
        if (valid && isForm && node.id && node.isConnected) {
          for (const control of node.elements) {
            if (
              control.hasAttribute('form') &&
              !node.contains(control) &&
              !this.#isValidCandidate(control)
            ) {
              valid = false;
              break;
            }
          }
        }
        this.#psValidCache.set(node, valid);
      }
      return astName === 'invalid' ? !valid : valid;
    }
    return false;
  }

  /**
   * Evaluates An+B mathematically.
   * @private
   * @param {import('css-tree').CssNode} ast - The AST.
   * @param {Element} node - The Element node.
   * @param {string} nthName - The name of the nth pseudo-class.
   * @param {import('../index.js').FindOptions} opt - Options.
   * @returns {boolean} True if matches, otherwise false.
   */
  #matchAnPlusB(ast, node, nthName, opt) {
    const { parentNode } = node;
    if (!parentNode && node !== this.#evaluator.root) {
      return false;
    }
    if (!this.#anbCache) {
      this.#anbCache = new WeakMap();
    }
    let anb = this.#anbCache.get(ast);
    if (anb === undefined) {
      const {
        nth: { a, b, name: nthIdentName },
        selector
      } = ast;
      anb = {
        a: 0,
        b: 0,
        isLast: nthName.includes('last'),
        isOfType: nthName.includes('of-type'),
        selector: null
      };
      if (nthIdentName) {
        const identName = nthIdentName.toLowerCase();
        if (identName === 'even') {
          anb.a = 2;
          anb.b = 0;
        } else if (identName === 'odd') {
          anb.a = 2;
          anb.b = 1;
        }
      } else {
        const intA = parseInt(a);
        if (Number.isInteger(intA)) {
          anb.a = intA;
        }
        const intB = parseInt(b);
        if (Number.isInteger(intB)) {
          anb.b = intB;
        }
      }
      if (selector && /^nth-(?:last-)?child$/.test(nthName)) {
        anb.selector = selector;
      }
      this.#anbCache.set(ast, anb);
    }
    const { a, b, isLast, isOfType, selector: anbSelector } = anb;
    let pos;
    if (!parentNode) {
      if (anbSelector) {
        const selectorBranches = this.#getSelectorBranches(anbSelector);
        if (
          !this.#filterNthChildOfSelectorBranches(selectorBranches, node, opt)
        ) {
          return false;
        }
      }
      pos = 1;
    } else {
      if (!this.#nthIndexCache) {
        this.#nthIndexCache = new WeakMap();
      }
      let parentCache = this.#nthIndexCache.get(parentNode);
      if (parentCache === undefined) {
        parentCache = new Map();
        this.#nthIndexCache.set(parentNode, parentCache);
      }
      let indexMap = parentCache.get(ast);
      if (indexMap === undefined) {
        indexMap = new Map();
        parentCache.set(ast, indexMap);
        let currentPos = 1;
        let current = isLast
          ? parentNode.lastElementChild
          : parentNode.firstElementChild;
        if (anbSelector) {
          const selectorBranches = this.#getSelectorBranches(anbSelector);
          while (current) {
            if (
              this.#filterNthChildOfSelectorBranches(
                selectorBranches,
                current,
                opt
              )
            ) {
              indexMap.set(current, currentPos++);
            }
            current = isLast
              ? current.previousElementSibling
              : current.nextElementSibling;
          }
        } else {
          const typeCounts = new Map();
          while (current) {
            if (isOfType) {
              const typeKey = `${current.localName}|${current.namespaceURI}`;
              const tPos = (typeCounts.get(typeKey) || 0) + 1;
              typeCounts.set(typeKey, tPos);
              indexMap.set(current, tPos);
            } else {
              indexMap.set(current, currentPos++);
            }
            current = isLast
              ? current.previousElementSibling
              : current.nextElementSibling;
          }
        }
      }
      pos = indexMap.get(node);
      if (pos === undefined) {
        return false;
      }
    }
    if (a === 0) {
      return pos === b;
    }
    const diff = pos - b;
    if (diff % a !== 0) {
      return false;
    }
    return a > 0 ? diff >= 0 : diff <= 0;
  }

  /**
   * Gets selector branches from cache or parses them.
   * @private
   * @param {import('css-tree').CssNode} selector - The AST.
   * @returns {Array<Array<object>>} The twig branches.
   */
  #getSelectorBranches(selector) {
    let branches = this.#astCache.get(selector);
    if (branches) {
      return branches;
    }
    const walkedResult = walkAST(selector);
    branches = walkedResult.branches.map(leaves =>
      this.#createTwigBranch(leaves)
    );
    this.#astCache.set(selector, branches);
    return branches;
  }

  /**
   * Checks if a node matches any of the given selector branches.
   * @private
   * @param {Array<Array<object>>} branches - The twig branches to test.
   * @param {Element} node - The element node to match against.
   * @param {import('../index.js').FindOptions} opt - Options.
   * @returns {boolean} True if any branch matches, otherwise false.
   */
  #filterNthChildOfSelectorBranches(branches, node, opt) {
    const prevDir = opt.dir;
    let filterMatch = false;
    for (const branch of branches) {
      if (this.#matchTwigBranch(branch, node, opt)) {
        filterMatch = true;
        break;
      }
    }
    opt.dir = prevDir;
    return filterMatch;
  }

  /**
   * Matches a twig branch, walking its combinators from right to left.
   * @private
   * @param {Array<object>} branch - The twig branch.
   * @param {Element} node - The Element node.
   * @param {import('../index.js').FindOptions} opt - Options.
   * @returns {boolean} True if matches, otherwise false.
   */
  #matchTwigBranch(branch, node, opt) {
    const lastIndex = branch.length - 1;
    const { leaves } = branch[lastIndex];
    let bool = this.#evaluator.matchLeaves(leaves, node, opt);
    if (bool && lastIndex > 0) {
      const initialPoolIndex = this.#setPoolIndex;
      let currentNodes = this.#acquireSet();
      currentNodes.add(node);
      for (let i = lastIndex - 1; i >= 0; i--) {
        const twig = branch[i];
        const isLastStep = i === 0;
        const nextNodes = isLastStep ? null : this.#acquireSet();
        let hasMatch = false;
        opt.dir = DIR_PREV;
        for (const nextNode of currentNodes) {
          for (const matchedNode of this.#evaluator.yieldCombinatorMatches(
            twig,
            nextNode,
            opt
          )) {
            hasMatch = true;
            if (isLastStep) {
              break;
            }
            nextNodes.add(matchedNode);
          }
          if (isLastStep && hasMatch) {
            break;
          }
        }
        if (!hasMatch) {
          bool = false;
          break;
        }
        if (isLastStep) {
          bool = true;
        } else {
          currentNodes = nextNodes;
        }
      }
      this.#setPoolIndex = initialPoolIndex;
    }
    return bool;
  }

  /**
   * Matches logical pseudo-class functions.
   * @private
   * @param {import('css-tree').CssNode} astData - The AST data.
   * @param {Element} node - The Element node.
   * @param {import('../index.js').FindOptions} [opt] - Options.
   * @returns {boolean} True if matches, otherwise false.
   */
  #matchLogicalPseudoFunc(astData, node, opt = {}) {
    const { astName, isInvalidShadow, twigBranches } = astData;
    if (astName === 'has') {
      return this.#evaluateHasPseudo(astData, node, opt) === node;
    }
    const isShadowRoot =
      (opt.isShadowRoot || this.#evaluator.shadow) &&
      node.nodeType === DOCUMENT_FRAGMENT_NODE;
    if (isShadowRoot && isInvalidShadow) {
      return false;
    }
    const prevForgive = opt.forgive;
    const prevDir = opt.dir;
    opt.forgive = astName === 'is' || astName === 'where';
    opt.dir = undefined;
    const l = twigBranches.length;
    let bool = false;
    for (let i = 0; i < l; i++) {
      bool = this.#matchTwigBranch(twigBranches[i], node, opt);
      if (bool) {
        break;
      }
    }
    opt.forgive = prevForgive;
    opt.dir = prevDir;
    return astName === 'not' ? !bool : bool;
  }

  /**
   * Evaluates :has() pseudo-class.
   * @private
   * @param {import('css-tree').CssNode} astData - The AST data.
   * @param {Element} node - The Element node.
   * @param {import('../index.js').FindOptions} [opt] - Options.
   * @returns {Element|null} The matched node.
   */
  #evaluateHasPseudo(astData, node, opt = {}) {
    const { branches } = astData;
    let bool = false;
    if (!this.#psHasFilterCache) {
      this.#psHasFilterCache = new WeakMap();
    }
    let rootCache = this.#psHasFilterCache.get(this.#evaluator.root);
    if (rootCache === undefined) {
      rootCache = new WeakMap();
      this.#psHasFilterCache.set(this.#evaluator.root, rootCache);
    }
    for (const leaves of branches) {
      if (!rootCache.has(leaves)) {
        const filterResult = this.#buildHasAllowlist(leaves);
        rootCache.set(leaves, filterResult);
      }
      const allowlist = rootCache.get(leaves);
      if (
        allowlist &&
        allowlist.seeded &&
        node.nodeType !== DOCUMENT_FRAGMENT_NODE &&
        !allowlist.set.has(node)
      ) {
        // The allowlist starts with the first element carrying the id only.
        if (allowlist.idSeed) {
          this.#addDuplicateIdsToAllowlist(allowlist);
        }
        if (!allowlist.set.has(node)) {
          continue;
        }
      }
      bool = this.#matchHasPseudoFunc(leaves, node, opt);
      if (bool) {
        break;
      }
    }
    if (!bool) {
      return null;
    }
    if (
      (opt.isShadowRoot || this.#evaluator.shadow) &&
      node.nodeType === DOCUMENT_FRAGMENT_NODE
    ) {
      return this.#evaluator.verifyShadowHost ? node : null;
    }
    return node;
  }

  /**
   * Builds an Allowlist for the :has() branch using a sparse seed element.
   * @private
   * @param {Array<import('css-tree').CssNode>} leaves - The AST leaves of the selector branch.
   * @returns {object|null} The wrapper object containing the WeakSet, or null.
   */
  #buildHasAllowlist(leaves) {
    if (
      this.#evaluator.shadow ||
      this.#evaluator.node.nodeType === DOCUMENT_FRAGMENT_NODE
    ) {
      return null;
    }
    const { seed } = findBestSeed(leaves);
    if (!seed) {
      return null;
    }
    let seedElements = null;
    let isSingleNode = false;
    if (seed.type === 'id') {
      if (typeof this.#evaluator.root.getElementById === 'function') {
        const node = this.#evaluator.root.getElementById(seed.value);
        if (node) {
          seedElements = node;
          isSingleNode = true;
        }
      }
    } else if (seed.type === 'class') {
      if (typeof this.#evaluator.root.getElementsByClassName === 'function') {
        seedElements = this.#evaluator.root.getElementsByClassName(seed.value);
      }
    } else if (seed.type === 'tag') {
      if (typeof this.#evaluator.root.getElementsByTagName === 'function') {
        seedElements = this.#evaluator.root.getElementsByTagName(seed.value);
      }
    }
    if (!seedElements) {
      return null;
    }
    const len = isSingleNode ? 1 : seedElements.length;
    if (len === 0 || len > HEX * HEX) {
      return null;
    }
    const visitedAncestors = new Set();
    const filterResult = {
      idSeed: isSingleNode ? seedElements : null,
      seeded: true,
      set: new WeakSet(),
      visitedAncestors
    };
    const list = filterResult.set;
    if (this.#evaluator.node) {
      list.add(this.#evaluator.node);
    }
    for (let i = 0; i < len; i++) {
      const current = isSingleNode ? seedElements : seedElements[i];
      if (current) {
        populateHasAllowlist(current, list, visitedAncestors);
      }
    }
    return filterResult;
  }

  /**
   * Adds the other elements sharing the id of the seed to the Allowlist.
   * getElementById() answers with the first one in tree order, so only the
   * elements following it are visited.
   * @private
   * @param {object} allowlist - The Allowlist seeded with an id.
   * @returns {void}
   */
  #addDuplicateIdsToAllowlist(allowlist) {
    const { idSeed, set, visitedAncestors } = allowlist;
    allowlist.idSeed = null;
    const { root } = this.#evaluator;
    const walker = this.#evaluator.document.createTreeWalker(
      root,
      SHOW_ELEMENT
    );
    walker.currentNode = idSeed;
    let refNode = walker.nextNode();
    while (refNode) {
      if (refNode.id === idSeed.id) {
        populateHasAllowlist(refNode, set, visitedAncestors);
      }
      refNode = walker.nextNode();
    }
  }

  /**
   * Retrieves a cleared Set from the pool.
   * @private
   * @returns {Set<object>} A cleared Set instance.
   */
  #acquireSet() {
    if (this.#setPoolIndex === this.#setPool.length) {
      this.#setPool.push(new Set());
    }
    const set = this.#setPool[this.#setPoolIndex++];
    set.clear();
    return set;
  }

  /**
   * Matches the :has() pseudo-class function.
   * @private
   * @param {Array<import('css-tree').CssNode>} astLeaves - The AST leaves.
   * @param {Element} node - The Element node.
   * @param {import('../index.js').FindOptions} [opt] - Options.
   * @returns {boolean} True if matched, otherwise false.
   */
  #matchHasPseudoFunc(astLeaves, node, opt = {}) {
    let combo;
    let startIndex = 0;
    if (astLeaves[0].type === COMBINATOR) {
      combo = astLeaves[0];
      startIndex = 1;
    } else {
      combo = { name: ' ', type: COMBINATOR };
      startIndex = 0;
    }
    const twigLeaves = [];
    const l = astLeaves.length;
    let nextComboIndex = startIndex;
    for (; nextComboIndex < l; nextComboIndex++) {
      if (astLeaves[nextComboIndex].type === COMBINATOR) {
        break;
      }
      twigLeaves.push(astLeaves[nextComboIndex]);
    }
    const twig = { combo, leaves: twigLeaves };
    opt.dir = DIR_NEXT;
    const remainingLeaves = astLeaves.slice(nextComboIndex);
    return this.#hasCombinatorMatch(twig, node, remainingLeaves, opt);
  }

  /**
   * Evaluates if any combinator match satisfies the condition to short-circuit.
   * @private
   * @param {import('./processor.js').ProcessedBranch} twig - The AST twig object.
   * @param {Element} node - The Element node.
   * @param {Array<object>} remainingLeaves - The remaining AST leaves.
   * @param {import('../index.js').FindOptions} opt - Options.
   * @returns {boolean} True if matched, otherwise false.
   */
  #hasCombinatorMatch(twig, node, remainingLeaves, opt) {
    const {
      combo: { name: comboName },
      leaves
    } = twig;
    const isLastLeaf = remainingLeaves.length === 0;
    switch (comboName) {
      case '+': {
        const refNode = node.nextElementSibling;
        return refNode
          ? this.#checkNode(refNode, leaves, remainingLeaves, opt)
          : false;
      }
      case '~': {
        let refNode = node.nextElementSibling;
        while (refNode) {
          if (this.#checkNode(refNode, leaves, remainingLeaves, opt)) {
            return true;
          }
          refNode = refNode.nextElementSibling;
        }
        return false;
      }
      case '>': {
        let refNode = node.firstElementChild;
        while (refNode) {
          if (this.#checkNode(refNode, leaves, remainingLeaves, opt)) {
            return true;
          }
          refNode = refNode.nextElementSibling;
        }
        return false;
      }
      case ' ':
      default: {
        const [leaf] = leaves;
        const filterLeaves = this.#evaluator.getFilterLeaves(leaves);
        const isLastFilter = filterLeaves.length === 0;
        if (leaf.type === CLASS_SELECTOR && canUseFastClassSearch(node)) {
          const leafName = unescapeSelector(leaf.name);
          const collection = node.getElementsByClassName(leafName);
          for (let i = 0, len = collection.length; i < len; i++) {
            const item = collection[i];
            if (
              isLastFilter ||
              this.#evaluator.matchLeaves(filterLeaves, item, opt)
            ) {
              if (isLastLeaf) {
                return true;
              }
              if (this.#matchHasPseudoFunc(remainingLeaves, item, opt)) {
                return true;
              }
            }
          }
          return false;
        }
        if (
          leaf.type === TYPE_SELECTOR &&
          canUseFastTagSearch(node, leaf.name) &&
          leaf.name !== '*'
        ) {
          const leafName = unescapeSelector(leaf.name);
          const collection = node.getElementsByTagName(leafName);
          for (let i = 0, len = collection.length; i < len; i++) {
            const item = collection[i];
            if (
              isLastFilter ||
              this.#evaluator.matchLeaves(filterLeaves, item, opt)
            ) {
              if (isLastLeaf) {
                return true;
              }
              if (this.#matchHasPseudoFunc(remainingLeaves, item, opt)) {
                return true;
              }
            }
          }
          return false;
        }
        if (
          leaf.type === ID_SELECTOR &&
          canUseFastIdSearch(node, this.#evaluator.root)
        ) {
          const leafName = unescapeSelector(leaf.name);
          const foundNode = this.#evaluator.root.getElementById(leafName);
          if (foundNode && foundNode !== node && node.contains(foundNode)) {
            if (
              isLastFilter ||
              this.#evaluator.matchLeaves(filterLeaves, foundNode, opt)
            ) {
              if (isLastLeaf) {
                return true;
              }
              if (this.#matchHasPseudoFunc(remainingLeaves, foundNode, opt)) {
                return true;
              }
            }
          }
        }
        const walker = this.#evaluator.createTreeWalker(node, { force: true });
        let currentNode = walker.firstChild();
        while (currentNode) {
          if (this.#checkNode(currentNode, leaves, remainingLeaves, opt)) {
            return true;
          }
          currentNode = walker.nextNode();
        }
        return false;
      }
    }
  }

  /**
   * Checks if a target node satisfies the given conditions.
   * @private
   * @param {Element} refNode - The element node to check.
   * @param {Array<import('css-tree').CssNode>} leaves - The current AST leaves.
   * @param {Array<import('css-tree').CssNode>} remainingLeaves - The remaining AST leaves.
   * @param {import('../index.js').FindOptions} opt - Options.
   * @returns {boolean} True if matched, otherwise false.
   */
  #checkNode(refNode, leaves, remainingLeaves, opt) {
    if (this.#evaluator.matchLeaves(leaves, refNode, opt)) {
      if (remainingLeaves.length === 0) {
        return true;
      }
      if (this.#matchHasPseudoFunc(remainingLeaves, refNode, opt)) {
        return true;
      }
    }
    return false;
  }
}
