import test from 'node:test';
import assert from 'node:assert/strict';
import { numberToVietnamese } from '../../FE/src/utils/numberToVietnamese.js';

test('numberToVietnamese converts Vietnamese currency edge cases accurately', () => {
  assert.equal(numberToVietnamese(0), 'Không đồng');
  assert.equal(numberToVietnamese(5), 'Năm đồng');
  assert.equal(numberToVietnamese(10), 'Mười đồng');
  assert.equal(numberToVietnamese(11), 'Mười một đồng');
  assert.equal(numberToVietnamese(15), 'Mười lăm đồng');
  assert.equal(numberToVietnamese(21), 'Hai mươi mốt đồng');
  assert.equal(numberToVietnamese(24), 'Hai mươi tư đồng');
  assert.equal(numberToVietnamese(25), 'Hai mươi lăm đồng');
  assert.equal(numberToVietnamese(105), 'Một trăm lẻ năm đồng');
  assert.equal(numberToVietnamese(105000), 'Một trăm lẻ năm nghìn đồng');
  assert.equal(numberToVietnamese(46250), 'Bốn mươi sáu nghìn hai trăm năm mươi đồng');
  assert.equal(numberToVietnamese(1250000), 'Một triệu hai trăm năm mươi nghìn đồng');
  assert.equal(numberToVietnamese(10000000), 'Mười triệu đồng');
  assert.equal(
    numberToVietnamese(15505000),
    'Mười lăm triệu năm trăm lẻ năm nghìn đồng'
  );
  assert.equal(numberToVietnamese(1000000000), 'Một tỷ đồng');
  assert.equal(
    numberToVietnamese(1000005000),
    'Một tỷ không trăm lẻ năm nghìn đồng'
  );
});
