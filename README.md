# AQUIFER AI — Premium

### AI-Powered Groundwater Intelligence, Forecasting & Contamination Monitoring

AQUIFER AI is an intelligent groundwater monitoring and decision-support platform designed to help analyse groundwater conditions, identify potential risks, forecast groundwater-level trends, and support sustainable water-resource management.

The platform combines an interactive React dashboard with AI-powered agents and automated workflows built using n8n.

> **Important:** This project currently includes simulated demonstration datasets. Simulated measurements, forecasts, risk scores and alerts must not be interpreted as verified field measurements or expert-validated assessments.

---

## Project Overview

AQUIFER AI brings groundwater intelligence into one platform through:

- Interactive groundwater monitoring dashboard.
- Well-level analytics and risk assessment.
- Groundwater-level forecasting.
- Salinity and contamination risk monitoring.
- GIS-based spatial risk visualisation.
- AI conversational assistant.
- Voice-enabled interaction.
- Automated alerts and report generation.
- Data-quality monitoring and transparent source attribution.

The initial demonstration focuses on groundwater monitoring in the Al Dhafra region of the UAE.

## Technology Stack

### Frontend
- React.js
- TypeScript
- Vite
- Modern CSS
- Interactive charts and dashboard components

### Backend and Automation
- n8n Cloud
- REST API and webhook integrations
- AI Agent workflows
- Workflow-based analytics and automation

### Data and Analytics
- Python-compatible analytics architecture
- Groundwater time-series analysis
- Forecasting and trend detection
- Salinity and contamination risk indicators
- GIS and spatial analysis

### Deployment
- GitHub
- GitHub Actions
- GitHub Pages
- n8n Cloud

**Architecture:** The frontend communicates directly with the n8n webhook API. Cloudflare proxy infrastructure is not part of the intended architecture.

---

## System Architecture

```text
                 USER
                   |
                   v
          AQUIFER AI FRONTEND
             React + Vite
                   |
                   v
          n8n REST API / Webhooks
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
     WF01        WF02        WF03
   Data          Groundwater  Contamination
   Acquisition   Forecasting  & GIS
       |           |           |
       +-----------+-----------+
                   |
                   v
              WF04
         Central AI Assistant
                   |
             +-----+-----+
             |           |
             v           v
           WF05        WF06
           Voice       Alerts
           Interface   & Reports
             |           |
             +-----+-----+
                   |
                   v
            FRONTEND RESPONSE
```

## n8n Workflow Structure

The platform is designed around six main workflows.

| Workflow | Responsibility |
|---|---|
| WF01 | Data Acquisition and Data Management |
| WF02 | Groundwater Analytics and Forecasting |
| WF03 | Contamination Risk and GIS |
| WF04 | Central AI Assistant |
| WF05 | Website and Telephone Voice |
| WF06 | Alerts and Reports |

### WF01 — Data Acquisition and Data Management

Responsible for:
- Collecting and processing groundwater information.
- Managing well records and monitoring datasets.
- Validating incoming measurements.
- Tracking data quality and source information.
- Distinguishing simulated and verified records.

### WF02 — Groundwater Analytics and Forecasting

Responsible for:
- Groundwater-level trend analysis.
- Historical time-series processing.
- Forecast generation.
- Forecast confidence intervals and bounds.
- Multiple forecasting horizons: 15, 30, 90 and 180 days.

Forecast responses should contain clearly defined projected values, timestamps, units and series data.

### WF03 — Contamination Risk and GIS

Responsible for:
- Salinity-risk analysis.
- Potential contamination assessment.
- Spatial relationships between wells and potential pollution sources.
- Risk classification and mapping.
- Monitoring recommendations.

Salinity measurements alone must not be treated as proof of contamination from a particular source.

### WF04 — Central AI Assistant

The main intelligence and orchestration workflow.

Responsible for:
- Understanding user questions.
- Calling the appropriate backend tools.
- Retrieving groundwater analytics.
- Explaining well conditions.
- Providing monitoring recommendations.
- Coordinating the other workflows.

The assistant must clearly communicate when a tool is unavailable or when information is simulated.

### WF05 — Website and Telephone Voice

Responsible for:
- Receiving voice transcripts and text requests.
- Connecting user requests to WF04.
- Returning assistant responses.
- Supporting voice interaction through the frontend.

### WF06 — Alerts and Reports

Responsible for:
- Generating groundwater risk alerts.
- Managing alert status and history.
- Retrieving stored alerts.
- Generating regional and well-level reports.
- Supporting automated monitoring notifications.

Alert generation and persistent alert storage must be tested separately.

---

## Frontend Features

The frontend is intended to provide the following modules:

1. **Dashboard** — Regional groundwater overview and key indicators.
2. **Well Monitoring** — Individual well measurements and historical trends.
3. **Forecasting Lab** — Groundwater-level projections and forecast visualisation.
4. **Contamination Intelligence** — Salinity and potential contamination risks.
5. **GIS Intelligence** — Spatial visualisation and well-risk relationships.
6. **AI Assistant** — Natural-language groundwater queries.
7. **Voice Assistant** — Voice-based interaction with the AI assistant.
8. **Alerts Centre** — Critical, high, medium and low-risk alerts.
9. **Reports** — Groundwater monitoring and regional assessment reports.

---

## Getting Started

### Prerequisites

- Node.js and npm
- Git
- GitHub account
- Access to the configured n8n instance

### Installation

Clone the repository:

```bash
git clone https://github.com/Zoroluf/aquifer-ai-premium.git
cd aquifer-ai-premium
```

Install dependencies:

```bash
npm install
```

Create a local environment file named `.env.local`:

```env
VITE_API_BASE_URL=https://mohammadrehanh.app.n8n.cloud/webhook/aquifer/api
VITE_USE_LIVE_API=true
VITE_N8N_API_KEY=your_local_api_key
```

Replace the placeholder with the appropriate locally configured credential. Never commit real API keys.

Start the development server:

```bash
npm run dev
```

Open the local URL provided by Vite.

### Production Build

```bash
npm run build
```

### TypeScript Validation

```bash
npx tsc --noEmit
```

---

## Environment Configuration

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Base URL for the n8n webhook API |
| `VITE_USE_LIVE_API` | Enables live API integration |
| `VITE_N8N_API_KEY` | API authentication credential |
| `VITE_BASE_PATH` | Frontend deployment base path |

For GitHub Actions:

- Store `VITE_N8N_API_KEY` as a GitHub Actions repository secret.
- Configure non-secret deployment settings as repository variables.
- Never expose credentials in source code, logs or committed files.

---

## Deployment

The frontend is deployed using GitHub Pages and GitHub Actions.

Repository:

https://github.com/Zoroluf/aquifer-ai-premium

Live application:

https://zoroluf.github.io/aquifer-ai-premium/

Deployment process:

1. Push changes to the `main` branch.
2. GitHub Actions runs the production build.
3. The build is deployed to GitHub Pages.
4. Verify the deployed application.
5. Test live API connectivity and application functionality.

The n8n backend must be configured and active independently of the frontend deployment.

---

## Data Integrity and Scientific Limitations

AQUIFER AI is a decision-support demonstration, not a replacement for hydrogeological investigations or laboratory testing.

The system must follow these principles:

- Clearly label simulated and verified data.
- Never invent groundwater measurements.
- Never present simulated forecasts as actual future observations.
- Display units consistently.
- Distinguish model estimates from measured values.
- Identify missing, stale and incomplete datasets.
- Avoid unsupported contamination conclusions.
- Clearly communicate unavailable data sources and tools.
- Do not claim expert validation without documented validation.

Real-world deployment requires verified monitoring-well records, laboratory measurements, pumping information, groundwater-flow information and appropriate expert review.

---

## Testing and Quality Assurance

Before considering a release complete, verify:

- All six n8n workflows are correctly configured.
- Required webhook endpoints respond successfully.
- Frontend request and backend response schemas match.
- Forecasting returns valid projected values and time-series data.
- Alerts can be generated, stored, retrieved and updated.
- AI Assistant can access its intended tools.
- Voice requests reach the Central Assistant and return responses.
- GIS and contamination modules handle missing data correctly.
- Simulated and verified datasets remain distinguishable.
- No secrets are committed to GitHub.
- TypeScript checks pass.
- Production build succeeds.
- GitHub Actions deployment succeeds.
- The live application is tested after deployment.

A successful build alone does not prove that backend integrations work.

---

## Project Status

AQUIFER AI is an actively developed project.

The system's intended architecture includes six n8n workflows and an integrated web dashboard. Individual features, backend connections, data sources and persistence mechanisms require functional verification before being described as production-ready.

## Future Development

- Integration with verified groundwater monitoring sources.
- Improved forecasting models.
- Expert-validated contamination thresholds.
- Real-time monitoring and automated alerts.
- Enhanced GIS capabilities.
- Persistent historical monitoring records.
- Advanced AI-powered groundwater insights.
- Improved reporting and decision-support tools.

---

## Author and Repository

**Project:** AQUIFER AI Premium

**GitHub:** https://github.com/Zoroluf/aquifer-ai-premium

**Deployment:** https://zoroluf.github.io/aquifer-ai-premium/

**Backend:** n8n Cloud

---

*Building intelligent tools for sustainable groundwater monitoring and water-resource management.*
