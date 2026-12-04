const express = require('express');

// Rotas do catálogo. Só chamam os serviços: nenhuma regra de negócio aqui.
// Erros de funções async vão direto para o middleware de erro do app.js (Express 5).
function createCatalogRoutes({ materialService, transportService }) {
  const router = express.Router();

  // GET /materials lista tudo; GET /materials?id=MAT-001 devolve só um.
  router.get('/materials', async (req, res) => {
    // Recarrega o índice para refletir o estado atual do repositório.
    await materialService.load();

    const { id } = req.query;
    if (id === undefined) {
      return res.json(materialService.listMaterials());
    }

    const material = materialService.getMaterial(id);
    if (!material) {
      return res.status(404).json({
        error: { code: 'MATERIAL_NOT_FOUND', message: 'Material não encontrado' },
      });
    }

    return res.json(material);
  });

  router.get('/vehicles', async (req, res) => {
    res.json(await transportService.listVehicles());
  });

  // Entrega concluída: o veículo ocupado volta a ficar disponível.
  router.post('/vehicles/:id/release', async (req, res) => {
    res.json(await transportService.releaseVehicle(req.params.id));
  });

  return router;
}

module.exports = createCatalogRoutes;
