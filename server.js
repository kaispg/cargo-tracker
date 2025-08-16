const express = require('express');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// Static file (frontend)
app.use(express.static('public'));
app.use(express.json());

// API Key dari environment (Railway)
const SHIP24_API_KEY = process.env.SHIP24_API_KEY;

app.get('/api/track/:awb', async (req, res) => {
  const awb = req.params.awb.trim();

  if (!SHIP24_API_KEY) {
    return res.status(500).json({ error: 'API key tidak disediakan' });
  }

  try {
    const response = await axios.get(`https://api.ship24.com/public/tracking/awbs/${awb}`, {
      headers: {
        'Authorization': `Bearer ${SHIP24_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    const data = response.data;

    if (data.statusCode === 200 && data.data[0]?.trackingResults.length > 0) {
      const result = data.data[0].trackingResults[0];
      res.json({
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
      res.json({ error: 'AWB tidak ditemui atau tiada rekod.' });
    }
  } catch (err) {
    console.error('API Error:', err.response?.data || err.message);
    res.status(500).json({
      error: 'Gagal panggil Ship24 API',
      details: err.response?.data?.message || err.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Backend berjalan di port ${PORT}`);
});

module.exports = app;