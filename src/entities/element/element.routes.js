const router = require('express').Router();

const controller = require('./element.controller');

router.get('/elements', controller.list);
router.get('/elements/:id', controller.detail);

module.exports = router;
