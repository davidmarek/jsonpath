// Builds the browser bundles, jsonpath.js and jsonpath.min.js.
var execFileSync = require('child_process').execFileSync;
var path = require('path');
var esbuild = require('esbuild');
var pkg = require('../package.json');

var root = path.join(__dirname, '..');

// Modules which don't work in browsers, or which aren't needed there
var replacements = {
  // lib/aesprim.js patches esprima at runtime using fs, so bundle the patched source instead
  './aesprim': function() {
    return execFileSync(process.execPath, [path.join(root, 'lib/aesprim.js')], { encoding: 'utf8' });
  },
  'assert': function() {
    return 'exports.ok = function(value, message) { if (!value) throw new Error(message); };';
  },
  // Only used by static-eval for function expressions, which are rejected before evaluation
  'escodegen': function() {
    return 'exports.generate = function() { throw new Error("Functions are not supported"); };';
  },
  // Only used by the parser's command line interface and grammar generator
  'fs': function() { return ''; },
  'path': function() { return ''; }
};

var replaceModules = {
  name: 'replace-modules',
  setup: function(build) {
    build.onResolve({ filter: /^(\.\/aesprim|assert|escodegen|fs|path)$/ }, function(args) {
      return { path: args.path, namespace: 'replaced' };
    });
    build.onLoad({ filter: /.*/, namespace: 'replaced' }, function(args) {
      return { contents: replacements[args.path](), loader: 'js' };
    });
  }
};

function bundle(outfile, minify) {
  return esbuild.build({
    entryPoints: [path.join(root, 'lib/index.js')],
    outfile: path.join(root, outfile),
    bundle: true,
    minify: minify,
    // Ignore "browser" in package.json, it would resolve to the previous build
    platform: 'neutral',
    mainFields: ['main'],
    target: 'es2015',
    format: 'iife',
    globalName: 'jsonpath',
    banner: { js: '/*! ' + pkg.name + ' ' + pkg.version + ' */' },
    // Also support CommonJS, bundlers resolve the "browser" field to this file
    footer: { js: 'if (typeof module === "object" && module.exports) module.exports = jsonpath;' },
    plugins: [replaceModules]
  });
}

Promise.all([bundle('jsonpath.js', false), bundle('jsonpath.min.js', true)]).catch(function() {
  process.exit(1);
});
