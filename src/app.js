const path = require('node:path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Repositórios (Integrante 4: PostgreSQL | Integrante 1: mocks iniciais)
// const catalogRepository = require('./database/catalogRepository');
// const dispatchRepository = require('./database/dispatchRepository');

// Serviços (Integrantes 1, 2 e 3)
// const materialService = ...
// const transportService = ...
// const dispatchService = ...
// const reportService = ...

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

// Routers da API (Integrantes 1 e 3)
// const createCatalogRoutes = require('./routes/catalogRoutes');
// const createDispatchRoutes = require('./routes/dispatchRoutes');
// app.use('/api', createCatalogRoutes({ materialService, transportService }));
// app.use('/api', createDispatchRoutes({ dispatchService, reportService }));

// 404 para rotas /api desconhecidas
app.use('/api', (req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Rota não encontrada',
    },
  });
});

// Middleware de erro padrão ({ error: { code, message } })
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const status = Number.isInteger(err.statusCode)
    ? err.statusCode
    : Number.isInteger(err.status)
      ? err.status
      : 500;
  const code = err.code || (status === 404 ? 'NOT_FOUND' : status < 500 ? 'BAD_REQUEST' : 'INTERNAL_ERROR');
  const message = err.message || 'Erro interno do servidor';

  res.status(status).json({
    error: {
      code,
      message,
    },
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Servidor FlowStock rodando em http://localhost:${PORT}`);
  });
}

module.exports = app;
