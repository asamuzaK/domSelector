/**
 * mapper.test.js
 */

/* api */
import { strict as assert } from 'node:assert';
import { LRUCache } from 'lru-cache';
import { JSDOM } from 'jsdom';
import { beforeEach, describe, it } from 'mocha';

/* test */
import { Mapper } from '../src/js/mapper.js';

describe('Mapper', () => {
  let window;
  let document;
  let context;

  beforeEach(() => {
    const dom = new JSDOM(
      '<!doctype html><html><body><div id="test"></div></body></html>'
    );
    window = dom.window;
    document = window.document;
    context = {
      window,
      document,
      documentCache: new Map(),
      documentCacheSize: undefined,
      onError: err => {
        throw err;
      }
    };
  });

  describe('correspond()', () => {
    it('should process and cache selector data on cache miss', () => {
      const mapper = new Mapper(context);
      const selector = 'div';
      const { ast, invalidate, nodes, selectorAST } =
        mapper.correspond(selector);
      assert.strictEqual(Array.isArray(ast), true, 'ast should be an array');
      assert.strictEqual(ast.length, 1, 'ast should have one branch entry');
      assert.strictEqual(
        Array.isArray(ast[0].branch),
        true,
        'ast entry should contain branch'
      );
      assert.strictEqual(
        typeof invalidate,
        'boolean',
        'invalidate should be a boolean'
      );
      assert.strictEqual(
        Array.isArray(nodes),
        true,
        'nodes should be an array'
      );
      assert.strictEqual(
        typeof selectorAST,
        'object',
        'selectorAST should be an object'
      );
      assert.strictEqual(
        Object.isFrozen(selectorAST),
        false,
        'selectorAST should not be frozen'
      );
      assert.strictEqual(
        nodes.length,
        ast.length,
        'nodes length should match ast length'
      );
      assert.strictEqual(
        context.documentCache.has(document),
        true,
        'should store document in cache'
      );
      const cachedItem = context.documentCache.get(document);
      assert.strictEqual(
        cachedItem.has(selector),
        true,
        'should store selector in document cache'
      );
    });

    it('should return reset AST wrappers and reuse cached selectorAST upon cache hit', () => {
      const mapper = new Mapper(context);
      const selector = '.test-class';
      const {
        ast: ast1,
        nodes: nodes1,
        selectorAST: selAST1
      } = mapper.correspond(selector);
      const originalBranch = ast1[0].branch;
      const originalUniversals = ast1[0].universals;
      ast1[0].dir = 'next';
      ast1[0].filtered = true;
      ast1[0].find = true;
      nodes1[0].push(document.getElementById('test'));

      const {
        ast: ast2,
        nodes: nodes2,
        selectorAST: selAST2
      } = mapper.correspond(selector);
      assert.notStrictEqual(
        ast1[0],
        ast2[0],
        'should return fresh wrapper object on cache hit'
      );
      assert.strictEqual(
        ast2[0].branch,
        originalBranch,
        'should reuse cached branch reference'
      );
      assert.strictEqual(
        ast2[0].universals,
        originalUniversals,
        'should reuse cached universals reference'
      );
      assert.strictEqual(ast2[0].dir, null, 'dir flag should be reset to null');
      assert.strictEqual(
        ast2[0].filtered,
        false,
        'filtered flag should be reset to false'
      );
      assert.strictEqual(
        ast2[0].find,
        false,
        'find flag should be reset to false'
      );
      assert.strictEqual(nodes2[0].length, 0, 'nodes array should be cleared');
      assert.strictEqual(
        Object.isFrozen(selAST2),
        false,
        'cached selectorAST should not be frozen'
      );
      assert.strictEqual(
        selAST1,
        selAST2,
        'should return the exact same selectorAST reference'
      );
    });

    it('should set invalidate flag to true for :has() pseudo-class', () => {
      const mapper = new Mapper(context);
      const { invalidate } = mapper.correspond('div:has(p)');
      assert.strictEqual(invalidate, true);
    });

    it('should set invalidate flag to true for nested :scope', () => {
      const mapper = new Mapper(context);
      assert.strictEqual(mapper.correspond(':not(:scope)').invalidate, true);
      assert.strictEqual(mapper.correspond('p:is(:SCOPE)').invalidate, true);
      assert.strictEqual(mapper.correspond(':scope > p').invalidate, false);
      assert.strictEqual(mapper.correspond(':not(.foo)').invalidate, false);
    });

    it('should keep invalidate flag as false for simple ID selector', () => {
      const mapper = new Mapper(context);
      const { invalidate } = mapper.correspond('#test');
      assert.strictEqual(invalidate, false);
    });

    it('should initialize new LRU cache entry in documentCache when missing', () => {
      const mapper = new Mapper(context);
      const selector = '.new-selector';
      context.documentCache.clear();
      assert.strictEqual(context.documentCache.has(document), false);
      mapper.correspond(selector);
      assert.strictEqual(context.documentCache.has(document), true);
      const cachedItem = context.documentCache.get(document);
      assert.strictEqual(cachedItem instanceof LRUCache, true);
      assert.strictEqual(cachedItem.has(selector), true);
    });

    it('should reuse documentCache entry instance for new selectors', () => {
      const mapper = new Mapper(context);
      const selector1 = '.first-selector';
      const selector2 = '.second-selector';
      mapper.correspond(selector1);
      const initialMap = context.documentCache.get(document);
      mapper.correspond(selector2);
      const reusedMap = context.documentCache.get(document);
      assert.strictEqual(initialMap, reusedMap);
      assert.strictEqual(reusedMap.has(selector1), true);
      assert.strictEqual(reusedMap.has(selector2), true);
    });

    it('should evict the least recently used selector once the document cache is full', () => {
      const mapper = new Mapper(context);
      const evictedSelector = '.bounded-selector-0';
      for (let i = 0; i < 4097; i++) {
        mapper.correspond(`.bounded-selector-${i}`);
      }
      const cachedItem = context.documentCache.get(document);
      assert.strictEqual(cachedItem.size, 4096);
      assert.strictEqual(cachedItem.has(evictedSelector), false);
      assert.strictEqual(cachedItem.has('.bounded-selector-4096'), true);
    });

    it('should reprocess an evicted selector and cache it again', () => {
      const mapper = new Mapper(context);
      const evictedSelector = '.evicted-selector';
      const { ast: astFirst, selectorAST: selectorASTFirst } =
        mapper.correspond(evictedSelector);
      const cachedEntryFirst = context.documentCache
        .get(document)
        .get(evictedSelector);

      for (let i = 0; i < 4097; i++) {
        mapper.correspond(`.roundtrip-selector-${i}`);
      }
      const cachedItem = context.documentCache.get(document);
      assert.strictEqual(cachedItem.has(evictedSelector), false);

      const { ast: astSecond, selectorAST: selectorASTSecond } =
        mapper.correspond(evictedSelector);
      const cachedEntrySecond = cachedItem.get(evictedSelector);
      assert.notStrictEqual(
        cachedEntrySecond,
        cachedEntryFirst,
        'should create a new cache entry after eviction'
      );
      assert.deepStrictEqual(astSecond, astFirst);
      assert.deepStrictEqual(selectorASTSecond, selectorASTFirst);
    });

    it('should set invalidate to true for complex nth-child in :is()', () => {
      const mapper = new Mapper(context);
      const { invalidate } = mapper.correspond(':is(p):nth-child(2 of .foo)');
      assert.strictEqual(invalidate, true);
    });

    it('should set invalidate to false when selector only has :is()', () => {
      const mapper = new Mapper(context);
      const { invalidate } = mapper.correspond(':is(p)');
      assert.strictEqual(invalidate, false);
    });

    it('should set invalidate to true for nth-child of selector', () => {
      const mapper = new Mapper(context);
      const { invalidate } = mapper.correspond(':nth-child(2 of .foo)');
      assert.strictEqual(invalidate, true);
    });

    it('should set invalidate to false for simple class selector', () => {
      const mapper = new Mapper(context);
      const { invalidate } = mapper.correspond('.simple-class');
      assert.strictEqual(invalidate, false);
    });

    it('should return fresh AST objects to prevent cache mutation', () => {
      const mapper = new Mapper(context);
      const selector = '.pure-cache-test';
      const { ast: ast1 } = mapper.correspond(selector);
      ast1[0].find = true;
      ast1[0].dir = 'prev';

      const { ast: ast2 } = mapper.correspond(selector);
      assert.notStrictEqual(ast1[0], ast2[0]);
      assert.strictEqual(ast2[0].find, false);
      assert.strictEqual(ast2[0].dir, null);
    });
  });
});
