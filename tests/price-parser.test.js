const test = require('node:test');
const assert = require('node:assert/strict');
const { PriceParser } = require('../js/price-parser.js');

test('PriceParser.parse rejects empty inputs', () => {
    assert.equal(PriceParser.parse(null).valid, false);
    assert.equal(PriceParser.parse(undefined).valid, false);
    assert.equal(PriceParser.parse('   ').valid, false);
});

test('PriceParser.parse handles Vietnamese thousands-dot prices without float misdetection', () => {
    const res1 = PriceParser.parse('125.000');
    assert.equal(res1.valid, true);
    assert.equal(res1.value, 125000);

    const res2 = PriceParser.parse('1.250.000 Đ', true);
    assert.equal(res2.valid, true);
    assert.equal(res2.value, 1250000);

    const res3 = PriceParser.parse('99.000 VND');
    assert.equal(res3.valid, true);
    assert.equal(res3.value, 99000);
});

test('PriceParser.parse rounds down numbers >= 1000 to nearest 1000', () => {
    const res1 = PriceParser.parse(125900);
    assert.equal(res1.valid, true);
    assert.equal(res1.value, 125000);

    const res2 = PriceParser.parse(125900.75);
    assert.equal(res2.valid, true);
    assert.equal(res2.value, 125000);
});

test('PriceParser.parse preserves free-text promotional input in manual mode', () => {
    const res = PriceParser.parse('Mua 1 tặng 1', true);
    assert.equal(res.valid, true);
    assert.equal(res.value, 'Mua 1 tặng 1');
    assert.equal(res.formatted, 'Mua 1 tặng 1');
});

test('PriceParser.parse rejects invalid dot/comma format in non-manual mode', () => {
    assert.equal(PriceParser.parse('12,50', false).valid, false);
    assert.equal(PriceParser.parse('-5000', false).valid, false);
});
