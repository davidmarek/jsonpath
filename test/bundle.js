var assert = require('assert');
var data = require('./data/store.json');

suite('browser bundles', function() {
  ['../jsonpath.js', '../jsonpath.min.js'].forEach(function(file) {
    test(file + ' supports the same queries', function() {
      var jp = require(file);
      assert.deepEqual(jp.query(data, '$.store.*~'), ['book', 'bicycle']);
      assert.deepEqual(jp.query(data, '$..book[?(@.price<9)].price'), [8.95, 8.99]);
      assert.equal(jp.query(data, '$..book[(@.length-1)]').length, 1);
      assert.throws(function() { jp.query(data, '$..book[?(@.title.sub("x"))]'); }, /Unsafe expression/);
      assert.throws(function() { jp.value({}, '$.__proto__.polluted', 1); }, /Unsafe key/);
    });
  });
});
