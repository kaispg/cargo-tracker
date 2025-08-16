const express = require('express');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static('public'));
app.use(express.json());

// Dapatkan API key dari Railway
const SHIP24_API_KEY = process.env.SHIP24_API_KEY;

if (!SHIP24_API_KEY) {
  console.warn('⚠️ SHIP24_API_KEY tidak ditemui! Pastikan dah set di Railway Variables');
}

app.get('/api/track/:awb', async (req, res) => {
  const awb = req.params.awb.trim();

  console.log('🔍 Tracking AWB:', awb);

  // Pastikan API key ada
  if (!SHIP24_API_KEY) {
    console.error('❌ API key tidak disediakan');
    return res.status(500).json({ error: 'Internal Error: API key missing' });
  }

  // URL penuh ke Ship24
  const ship24Url = `https://api.ship24.com/public/tracking/awbs/${awb}`;

  try {
    console.log('📨 Memanggil Ship24:', ship24Url);

    const response = await axios.get(ship24Url, {
      headers: {
        'Authorization': `Bearer ${SHIP24_API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000 // 10 saat
    });

    console.log('✅ Respons dari Ship24:', response.status);

    // Semak jika data ada
    if (response.data.statusCode === 200 && response.data.data?.[0]?.trackingResults?.length > 0) {
      const result = response.data.data[0].trackingResults[0];
      return res.json({
        awb: result.awb,
        origin: result.originAirport || 'N/A',
        destination: result.destinationAirport || 'N/A',
        status: result.status || 'Unknown',
        flight: result.flightNumber || 'N/A',
        events: result.events?.map(e => ({
          status: e.eventDescription,
          location: e.airportName || e.airportCode,
          datetime: new Date(e.eventTime * 1000).toLocaleString()
        })) || []
      });
    } else {
      console.log('📦 AWB tidak ditemui:', response.data);
      return res.json({ error: 'AWB tidak ditemui di Ship24' });
    }
  } catch (err) {
    // Log error penuh
    console.error('🔴 Error lengkap:', {
      message: err.message,
      status: err.response?.status,
      data: err.response?.data,
      url: err.config?.url,
      method: err.config?.method
    });

    if (err.code === 'ECONNABORTED') {
      return res.status(500).json({ error: '⏱️ Request timeout ke Ship24' });
    }

    if (err.response?.status === 401) {
      return res.status(500).json({ error: '🔐 Ship24: API key tidak sah (401 Unauthorized)' });
    }

    if (err.response?.status === 404) {
      return res.json({ error: '📦 AWB tidak wujud di Ship24' });
    }

    return res.status(500).json({
      error: '📡 Gagal panggil Ship24 API',
      details: err.response?.data?.message || err.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Backend berjalan di port ${PORT}`);
  console.log(`🔗 Gunakan: /api/track/123-4567890`);
});

module.exports = app;