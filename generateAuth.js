const crypto = require('crypto');

const partner_id = 2014148;
const partner_key = 'shpk464854514e594c774174516c6f427a6c6476554d6b5a564955756f564447';
const path = '/api/v2/shop/auth_partner';
const timestamp = Math.floor(Date.now() / 1000);

const base_string = `${partner_id}${path}${timestamp}`;

const sign = crypto
    .createHmac('sha256', partner_key)
    .update(base_string)
    .digest('hex');

const url = `https://partner.shopeemobile.com${path}?partner_id=${partner_id}&timestamp=${timestamp}&sign=${sign}&redirect=https://fleta-nondrinkable-odis.ngrok-free.dev/callback`;

console.log(url);