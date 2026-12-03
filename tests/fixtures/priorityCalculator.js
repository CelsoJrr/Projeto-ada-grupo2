const { existsSync } = require('node:fs');
const { join } = require('node:path');
const Module = require('node:module');

const calculatorPath = require.resolve('../../src/priority/priorityCalculator');
const constantsPath = join(__dirname, '../../src/shared/constants.js');

// Usa os valores da #2 nos testes enquanto a #3 não fornece o módulo compartilhado.
if (!existsSync(constantsPath)) {
  const requireModule = Module.prototype.require;
  Module.prototype.require = function (request) {
    if (this.filename === calculatorPath && request === '../shared/constants') {
      return { URGENCY_POINTS: { baixa: 10, media: 20, alta: 30, urgente: 40 } };
    }

    return requireModule.call(this, request);
  };

  try {
    module.exports = require(calculatorPath);
  } finally {
    Module.prototype.require = requireModule;
  }
} else {
  module.exports = require(calculatorPath);
}
