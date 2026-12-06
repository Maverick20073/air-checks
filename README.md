# AirCheckNow 🌍

**Real-time air quality and weather monitoring for any location worldwide.**

🔗 **Live demo:** https://air-checks.lovable.app

## Overview

AirCheckNow lets you check the air you're breathing. It shows live Air Quality Index (AQI), particulate matter levels (PM2.5 and PM10), and weather conditions, along with forecasts and personalized health alerts.

## Features

- 🌫️ **Real-time AQI** for locations worldwide
- 🔬 **Pollutant breakdown:** PM2.5 and PM10 readings
- 🌦️ **Weather data** alongside air quality
- 📈 **Forecasts** and pollution insights
- ⚠️ **Personalized health alerts** based on air quality levels
- 📱 Responsive design for desktop and mobile

## AQI Reference

| AQI Range | Category | Health Impact |
|-----------|----------|---------------|
| 0–50 | Good | Little or no risk |
| 51–100 | Moderate | Sensitive groups may be affected |
| 101–150 | Unhealthy for Sensitive Groups | Limit prolonged outdoor activity |
| 151–200 | Unhealthy | Everyone may be affected |
| 201–300 | Very Unhealthy | Health alert for all |
| 301+ | Hazardous | Emergency conditions |

## Tech Stack

- Built with [Lovable](https://lovable.dev)
- Frontend: React + TypeScript + Tailwind CSS *(typical Lovable stack, edit if different)*
- Data source: *(add your air quality / weather API here, e.g., OpenWeather, WAQI, IQAir)*

## Getting Started

```bash
# Clone the repository
git clone https://github.com/Maverick20073/air-checks.git

# Go to the project folder
cd air-checks

# Install dependencies
npm install

# Start the development server
npm run dev
```

### Environment Variables

Create a `.env` file if your API needs a key:

```
VITE_API_KEY=your_api_key_here
```

## Usage

1. Open the app.
2. Search for a city or allow location access.
3. View current AQI, PM2.5, PM10, and weather.
4. Check the forecast and health recommendations.

## Screenshots

<img width="1365" height="767" alt="Screenshot 2026-12-06 115150" src="https://github.com/user-attachments/assets/55aef7fb-6d7a-4c3f-90cc-3fee46b2b234" />
<img width="1365" height="767" alt="Screenshot 2026-12-06 115112" src="https://github.com/user-attachments/assets/b3e546cc-5f3f-450d-8a10-e7c385e925e1" />


## Roadmap

- [ ] Historical AQI trends
- [ ] Saved locations / favorites
- [ ] Push notifications for poor air quality
- [ ] Map view of pollution hotspots

## Contributing

Contributions are welcome. Fork the repo, create a branch, and open a pull request.

## License

MIT *(change if needed)*

## Author

**Maverick20073**
