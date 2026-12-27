# GasWatch

A kitchen gas-leak monitor that tries to tell a real leak from cooking steam. An Arduino Nano sounds a local alarm on its own, while a Node bridge and React dashboard adjust readings for humidity and temperature, show trends and log alerts.

**Stack:** Arduino Nano · MQ-2 · DHT11 · Node.js / Express · React 19 · Vite · TypeScript

## Architecture

```mermaid
flowchart LR
  S[MQ-2 + DHT11] --> N[Arduino Nano]
  N --> L[Local buzzer + LED]
  N -->|serial, 9600 baud| B[Node bridge :3001]
  B -->|REST| D[React dashboard :5173]
```

The local alarm does not depend on the computer or network. It uses a fixed threshold (raw ADC > 300, after a 30 s warm-up), so **heavy steam can still set off the buzzer**. Steam compensation applies only on the software side.

## Compensation and trend

```
compensated = raw − clamp(2.8·(RH − 50) + 1.2·(T − 24), 0, 250)
```

A least-squares slope over the last 10 samples estimates the time until the danger threshold (500 ADC). Coefficients are in [`server/compensationConfig.json`](server/compensationConfig.json). Classification is rule-based, not a trained model.

## Quick start (no hardware)

Requires Node.js 20.19+.

```bash
git clone https://github.com/Shree-svg/gaswatch.git
cd gaswatch
npm install
npm run server     # terminal 1
npm run dev        # terminal 2
```

Open http://localhost:5173 and turn on demo readings. Scenarios cover normal air, steam, cooking, gas leak, ADC saturation and sensor fault.

## Hardware

| Part | Nano pin |
|---|---|
| MQ-2 analog out | A0 |
| DHT11 data | D2 |
| Buzzer | D8 |
| LED | D9 |
| HC-05 TXD / RXD (optional) | D10 / D11 |

HC-05 RXD is a 3.3 V input, so put a voltage divider on D11.

Install Adafruit's **DHT sensor library**, then upload [`firmware/sentinel_firmware/sentinel_firmware.ino`](firmware/sentinel_firmware/sentinel_firmware.ino). The bridge finds the serial port automatically. Close the Arduino Serial Monitor first, or the port will be busy.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Dashboard dev server |
| `npm run server` | Serial bridge and API |
| `npm run build` | Type-check and production build |
| `npm run lint` | Lint with oxlint |

The bridge reads `PORT`, `HOST` and `ALLOWED_ORIGINS` from the shell environment. It does not load a `.env` file.

## Testing

UI, load and test-management work (Selenium IDE, JMeter, Jira) is documented in [performance/](performance/README.md) and the [testing report](docs/report/TESTING_REPORT.md). `npm test` is currently a placeholder and runs no tests.

## Known limitations

- **Not a certified safety device.** Do not rely on it in place of a commercial gas detector.
- The firmware sends each reading as both text and a checksummed packet, and the bridge parses both, which affects rolling windows and slope.
- SMS, email and emergency-call escalation are simulated.
- Model retraining on the calibration screen is a stub that returns fixed numbers.
- The API has no authentication. It binds to `127.0.0.1` by default; keep it there.

## More

[Architecture](docs/ARCHITECTURE.md) · [Requirements](docs/report/SRS.md) · [Diagrams](docs/diagrams/README.md)

## License

[MIT](LICENSE)
