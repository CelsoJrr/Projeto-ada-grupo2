// TEMPORÁRIO: apagar quando a #3 entregar src/shared/constants.js.
// Enquanto o arquivo não existe, os testes recebem os valores propostos na #2.
const { existsSync } = require('node:fs');
const { join } = require('node:path');
const Module = require('node:module');

if (!existsSync(join(__dirname, '../../src/shared/constants.js'))) {
  const originalRequire = Module.prototype.require;

  Module.prototype.require = function (request) {
    if (request === '../shared/constants') {
      return {
        URGENCY_POINTS: { baixa: 10, media: 20, alta: 30, urgente: 40 },
        MATERIAL_STATUS: ['pending', 'dispatched'],
        VEHICLE_STATUS: ['available', 'busy', 'maintenance'],
      };
    }

    return originalRequire.apply(this, arguments);
  };
}
