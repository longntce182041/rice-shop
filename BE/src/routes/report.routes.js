const express = require('express');
const { getSummary } = require('../controllers/report.controller');

const router = express.Router();

router.get('/summary', getSummary);

module.exports = router;
