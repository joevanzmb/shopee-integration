const express = require('express');
const axios = require('axios');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const app = express();

const partner_id = 2014148;
const partner_key = 'shpk464854514e594c774174516c6f427a6c6476554d6b5a564955756f564447';

const getShops = () => {
  if (!fs.existsSync(path.join(__dirname, 'shops.json'))) return {};
  return JSON.parse(fs.readFileSync(path.join(__dirname, 'shops.json'), 'utf8'));
};

const saveShop = (shop_id, data) => {
  const shops = getShops();
  shops[shop_id] = { ...shops[shop_id], ...data };
  fs.writeFileSync(path.join(__dirname, 'shops.json'), JSON.stringify(shops, null, 2));
};

app.get('/shops', (req, res) => {
  const shops = getShops();
  res.json(Object.keys(shops));
});

app.get('/callback', async (req, res) => {
  const { code, shop_id } = req.query;

  console.log("DAPAT CODE:", code);
  console.log("SHOP ID:", shop_id);

  const timestamp = Math.floor(Date.now() / 1000);
  const path = '/api/v2/auth/token/get';

  const base_string = `${partner_id}${path}${timestamp}`;

  const sign = crypto
    .createHmac('sha256', partner_key)
    .update(base_string)
    .digest('hex');

  try {
    const response = await axios.post(
      `https://partner.shopeemobile.com${path}?partner_id=${partner_id}&timestamp=${timestamp}&sign=${sign}`,
      {
        code,
        shop_id
      }
    );

    console.log("🔥 TOKEN:", response.data);

    if (response.data.access_token) {
      saveShop(shop_id, {
        access_token: response.data.access_token,
        refresh_token: response.data.refresh_token,
        timestamp: new Date().toISOString()
      });
      res.send("TOKEN BERHASIL DISIMPAN 🔥 Silakan cek kembali Dashboard (refresh halaman).");
    } else {
      res.send("Gagal mendapatkan akses token dari respons Shopee.");
    }

  } catch (err) {
    console.error("❌ ERROR TOKEN:", err.response?.data || err.message);
    res.send("ERROR TOKEN");
  }
});

app.listen(3000, () => console.log("Server jalan di 3000"));

app.get('/orders', async (req, res) => {
  const req_shop_id = req.query.shop_id;
  if (!req_shop_id) return res.status(400).json({ error: "Missing shop_id parameter" });

  const shop = getShops()[req_shop_id];
  if (!shop || !shop.access_token) return res.status(401).json({ error: "Shop not connected or missing token" });

  const access_token = shop.access_token;
  const shop_id = req_shop_id;
  const timestamp = Math.floor(Date.now() / 1000);
  const path = '/api/v2/order/get_order_list';

  const base_string = `${partner_id}${path}${timestamp}${access_token}${shop_id}`;

  const sign = crypto
    .createHmac('sha256', partner_key)
    .update(base_string)
    .digest('hex');

  try {
    const response = await axios.get(
      `https://partner.shopeemobile.com${path}`,
      {
        params: {
          partner_id,
          timestamp,
          access_token,
          shop_id,
          sign,
          time_range_field: "create_time",
          time_from: Math.floor(Date.now() / 1000) - 7 * 24 * 60 * 60,
          time_to: Math.floor(Date.now() / 1000),
          page_size: 50
        }
      }
    );

    console.log("🔥 ORDER:", response.data);
    res.json(response.data);

  } catch (err) {
    console.error("❌ ERROR ORDER:", err.response?.data || err.message);
    res.status(500).json({ error: "ERROR ORDER", details: err.response?.data || err.message });
  }
});

app.get('/order-detail', async (req, res) => {
  const req_shop_id = req.query.shop_id;
  if (!req_shop_id) return res.status(400).json({ error: "Missing shop_id parameter" });

  const shop = getShops()[req_shop_id];
  if (!shop || !shop.access_token) return res.status(401).json({ error: "Shop not connected or missing token" });

  const access_token = shop.access_token;
  const shop_id = req_shop_id;
  const timestamp = Math.floor(Date.now() / 1000);
  const path = '/api/v2/order/get_order_detail';

  const order_sn_list = req.query.order_sn;

  const base_string = `${partner_id}${path}${timestamp}${access_token}${shop_id}`;

  const sign = crypto
    .createHmac('sha256', partner_key)
    .update(base_string)
    .digest('hex');

  try {
    const response = await axios.get(
      `https://partner.shopeemobile.com${path}`,
      {
        params: {
          partner_id,
          timestamp,
          access_token,
          shop_id,
          sign,
          order_sn_list,
          response_optional_fields: "buyer_user_id,item_list,total_amount"
        }
      }
    );

    console.log("🔥 DETAIL:", response.data);
    res.json(response.data);

  } catch (err) {
    console.error("❌ ERROR DETAIL:", err.response?.data || err.message);
    res.status(500).json({ error: "ERROR DETAIL", details: err.response?.data || err.message });
  }
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/dashboard', (req, res) => {
  res.redirect('/dashboard.html');
});