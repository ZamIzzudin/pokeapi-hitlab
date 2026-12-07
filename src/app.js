const express = require('express');

const config = require('./config');
const { requestLogger } = require('./middlewares/log.middleware');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');

const elementRoutes = require('./entities/element/element.routes');
const pokemonRoutes = require('./entities/pokemon/pokemon.routes');

const app = express();
app.disable('x-powered-by');

// urutan app.use() = urutan eksekusi setiap request
app.use(requestLogger);
app.use(express.json());                                           // body application/json
app.use(express.urlencoded({ extended: true }));                   // body form urlencoded
app.use(config.upload.urlPrefix, express.static(config.upload.dir)); // layani file upload di /uploads

app.use(config.app.apiPrefix, elementRoutes); // /api/elements
app.use(config.app.apiPrefix, pokemonRoutes); // /api/pokemons

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
