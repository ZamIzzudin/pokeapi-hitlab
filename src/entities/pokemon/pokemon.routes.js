const router = require('express').Router();

const controller = require('./pokemon.controller');

router.get('/pokemons', controller.list);
router.get('/pokemons/:id', controller.detail);
router.delete('/pokemons/:id', controller.destroy);

module.exports = router;
