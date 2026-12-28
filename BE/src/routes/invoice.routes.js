const express = require('express');
const {
  listCustomers,
  createInvoice,
  listInvoices,
  getInvoiceById,
  updateInvoice,
  togglePayment,
  deleteInvoice,
} = require('../controllers/invoice.controller');

const router = express.Router();

router.get('/customers', listCustomers);
router.get('/', listInvoices);
router.post('/', createInvoice);
router.get('/:id', getInvoiceById);
router.put('/:id', updateInvoice);
router.patch('/:id/payment', togglePayment);
router.delete('/:id', deleteInvoice);

module.exports = router;
