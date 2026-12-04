const express = require('express');

/**
 * Cria o router das rotas de ranking, expedição, histórico e resumo.
 */
function createDispatchRoutes({ dispatchService, reportService }) {
  const router = express.Router();

  router.get('/priority', async (req, res, next) => {
    try {
      const ranking = await reportService.getRanking();
      res.status(200).json(ranking);
    } catch (error) {
      next(error);
    }
  });

  router.post('/dispatch', async (req, res, next) => {
    try {
      const result = await dispatchService.dispatchNext();
      const status = result.dispatched ? 201 : 200;
      res.status(status).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/dispatches', async (req, res, next) => {
    try {
      const dispatches = await reportService.listDispatches();
      res.status(200).json(dispatches);
    } catch (error) {
      next(error);
    }
  });

  router.get('/summary', async (req, res, next) => {
    try {
      const summary = await reportService.getSummary();
      res.status(200).json(summary);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

createDispatchRoutes.createDispatchRoutes = createDispatchRoutes;

module.exports = createDispatchRoutes;
