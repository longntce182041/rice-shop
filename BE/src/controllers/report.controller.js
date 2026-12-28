const { getRevenueSummary } = require('../services/report.service');

async function getSummary(req, res, next) {
  try {
    const { period, date } = req.query;
    const summary = await getRevenueSummary({ period, date });
    res.json(summary);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSummary,
};
