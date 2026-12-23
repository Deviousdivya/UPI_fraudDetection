<div align="center">

# 🛡️ UPI Guard

### Check a UPI transaction for fraud with a trained machine-learning model and transparent rules

[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite_6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=for-the-badge&logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)

<p>
<a href="http://localhost:8000"><b>🌐 App: http://localhost:8000</b></a> ·
<a href="http://localhost:8000/docs"><b>📘 API docs: http://localhost:8000/docs</b></a> ·
<a href="http://localhost:5173"><b>⚡ Dev server: http://localhost:5173</b></a>
<br/><sub>Local links work after you start the project. See <a href="#-getting-started">Getting started</a> below, or run <code>docker run -p 8000:8000 upi-guard</code>.</sub>
</p>

<img src="docs/landing.png" alt="UPI Guard landing page" width="92%" />

</div>

---

## 📌 Overview

UPI Guard takes the numbers behind a UPI transaction (the amount, and the sender's and receiver's balances before and after) and answers three questions in plain language:

1. **Is it safe, does it need a second look, or does it look like fraud?**
2. **Why?** Which rules fired, and which signals mattered most to the model.
3. **What should I do next?**

Two independent checks run on every request:

| Check | What it is | Why it is there |
| :--- | :--- | :--- |
| **Safety rules** | Six readable checks that money behaves the way money should (the amount can't exceed the balance, the receiver must actually be credited, and so on). | Clear, explainable, and independent of what the model happened to learn. |
| **Random Forest model** | 100 decision trees on 13 engineered signals, trained on 2.68 million transactions. | Catches patterns too subtle to write as rules, and gives a probability instead of a yes or no. |

This repository holds the **model** (from the original project), a new **FastAPI back end** that serves it, and a new **React + TypeScript front end**: a landing page, a guided checker and a model-insights page.

<div align="center">
<img src="docs/analyze.png" alt="The checker showing a fraud verdict with the reasons" width="48%" />
<img src="docs/insights.png" alt="The model insights page" width="48%" />
</div>

---

## ✨ Features

- **🏠 Modern landing page**: a clear hero with an animated example, real numbers from the notebook, a three-step explainer, an FAQ and one-click example cases.
- **🧭 Guided checker**: a Transfer / Payment switch, rupee fields with Indian digit grouping, "fill expected" helpers, an optional time of day, and inline validation.
- **⚡ One-click examples**: everyday payment, normal transfer, account drain, and numbers that don't add up.
- **🔍 Explainable results**: a verdict, a risk gauge, every rule that fired in plain English, the five signals that stood out to the model, key numbers and next steps.
- **🕘 Private history**: your recent checks stay in your browser only (`localStorage`); nothing is stored on the server.
- **📊 Model insights**: dataset funnel, a three-model comparison, the confusion matrix and the model's feature importance, all taken from the training notebook.
- **♿ Accessible and responsive**: keyboard navigable, screen-reader labels, visible focus, reduced-motion support and a mobile layout.
- **🧪 Tested API**: 18 automated tests run against the real trained model.

---

## 🧠 How a transaction is scored

```
 Transaction ──► validate (Pydantic) ──► build the 13 features
                                              │
                          ┌───────────────────┴───────────────────┐
                          ▼                                       ▼
                 Safety rules (6)                    Random Forest probability
                          └───────────────────┬───────────────────┘
                                              ▼
                       verdict, risk score, reasons, signals, advice
```

| Outcome | When | Risk score |
| :--- | :--- | :--- |
| **Likely fraud** (from the rules) | Any safety rule fires | 100% |
| **Likely fraud** (from the model) | No rule fires, but the model predicts fraud | The model's probability |
| **Take a second look** | No rule fires and the model says legitimate, but the probability is **15% or more** | The model's probability |
| **Looks safe** | No rule fires and the probability is under 15% | The model's probability |

The response always says whether the **rules** or the **model** made the call.

### The safety rules

| Rule | Fires when |
| :--- | :--- |
| `amount_exceeds_balance` | The amount is more than the sender's balance before. |
| `sender_balance_mismatch` | The sender's balance did not fall by the amount sent (more than a 20% gap). |
| `receiver_over_credited` | The receiver gained more than was sent. *(transfers)* |
| `receiver_not_updated` | Money left the sender but the receiver's balance did not change. *(transfers)* |
| `receiver_under_credited` | The receiver got less than 70% of the amount. *(transfers)* |
| `money_movement_inconsistent` | Sender loss plus receiver gain is not within 30% of twice the amount. *(transfers)* |

> **A deliberate change from the original app.** The checks that look at the receiver's balance only apply to **transfers**. A payment goes to a merchant, and in the training data merchants have no balance at all (0 before and 0 after), so those checks would flag every single payment as fraud. Every rule that fires is now reported, not only the first.

---

## 📈 The model

The saved pipeline (`backend/model/fraud_pipeline.pkl`) is a `StandardScaler` followed by a `RandomForestClassifier(n_estimators=100, class_weight={0: 1, 1: 10}, random_state=42)`, trained in [`notebook/upi-fraud-detection.ipynb`](notebook/upi-fraud-detection.ipynb) on the **PaySim** online-payments dataset.

| | |
| :--- | :--- |
| Dataset | 6,362,620 simulated transactions, 8,213 of them fraud (0.13%) |
| Used for training | 2,684,404 rows: `PAYMENT` and `TRANSFER` only |
| Held-out test | 25%: 671,101 transactions, 1,047 of them fraud |
| Features (13) | amount, four balances, hour, night flag, amount ratio, sender change, receiver change, empty-sender flag, empty-receiver flag, transfer flag |

Results on the held-out test set, as printed in the notebook:

| Model | Frauds caught (of 1,047) | Missed | False alarms |
| :--- | ---: | ---: | ---: |
| Logistic regression | 826 | 221 | 10 |
| Decision tree (depth 5) | 1,043 | 4 | 32 |
| **Random forest (used here)** | **1,046** | **1** | **0** |

### ⚠️ Read these numbers carefully

- PaySim is a **simulated** dataset, so near-perfect scores on it do **not** mean the same performance on live UPI traffic.
- The model only sees the amount, the four balances, the time and the type of payment. Banks use far more: devices, locations, behaviour over time.
- It only knows `PAYMENT` and `TRANSFER`, which is why those are the only types you can check.
- This is a learning and research project, **not** a replacement for a bank's own fraud protection.

---

## 🏗️ Project structure

```
UPI_fraudDetection/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app: routes, CORS, security headers, serves the built site
│   │   ├── schemas.py         # Pydantic request and response models (strict validation)
│   │   ├── features.py        # Builds the 13 features exactly as the notebook does
│   │   ├── rules.py           # The six safety rules
│   │   ├── model.py           # Loads the pipeline once; verdict thresholds; "what stood out"
│   │   └── model_card.json    # Dataset and evaluation facts taken from the notebook
│   ├── model/fraud_pipeline.pkl
│   ├── tests/test_api.py      # 18 tests against the real model
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/             # Landing, Analyze, Insights, NotFound
│       ├── components/        # Navbar, Footer, Gauge, ResultPanel, ScanCard, Reveal ...
│       └── lib/               # API client, presets, history, formatting
├── notebook/upi-fraud-detection.ipynb
├── Dockerfile                 # One container: builds the site, serves site + API
└── docs/                      # README screenshots
```

---

## 🚀 Getting started

> **Local links:** app <http://localhost:8000> · API docs <http://localhost:8000/docs> · dev server <http://localhost:5173>

### Prerequisites

- **Python 3.11** (the model was pickled with scikit-learn 1.2.2, which supports Python 3.8 to 3.11)
- **Node.js 20+**

### 1. Run the API

```bash
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

Interactive API docs are at <http://localhost:8000/docs>.

### 2. Run the website (development)

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173, proxies /api to http://127.0.0.1:8000
```

### 3. Or run everything as one app

```bash
cd frontend && npm install && npm run build
cd ../backend && uvicorn app.main:app --port 8000      # now serves the site at http://localhost:8000
```

### Docker

```bash
docker build -t upi-guard .
docker run -p 8000:8000 upi-guard                       # http://localhost:8000
```

### Tests

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

---

## 🔌 API reference

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Liveness check. |
| `GET` | `/api/model` | Dataset facts, model comparison, confusion matrix and feature importance. |
| `POST` | `/api/predict` | Score one transaction. |

### `POST /api/predict`

```json
{
  "type": "TRANSFER",
  "amount": 84000,
  "oldbalanceOrg": 84000,
  "newbalanceOrig": 0,
  "oldbalanceDest": 0,
  "newbalanceDest": 0,
  "hour": 3
}
```

`type` is `PAYMENT` or `TRANSFER`. `hour` (0 to 23) is optional and defaults to the current hour in India. Unknown fields, negative balances and a zero amount are rejected with `422`.

```json
{
  "verdict": "fraud",
  "is_fraud": true,
  "risk_score": 1.0,
  "model_probability": 0.989,
  "decision_source": "rules",
  "rules": [
    { "id": "receiver_not_updated", "title": "Receiver's balance did not change", "detail": "Money left the sender but nothing arrived in the receiving account." }
  ],
  "signals": [
    { "feature": "type_TRANSFER", "label": "Transfer to a person", "value": 1, "share": 0.4, "direction": "high", "explanation": "..." }
  ],
  "metrics": { "amount_ratio": 0.99999, "sender_balance_change": 84000, "receiver_balance_change": 0, "hour": 3, "is_night": 1 },
  "advice": ["Do not go ahead with this transaction.", "..."],
  "features": { "tx_type": "TRANSFER", "amount": 84000, "...": "..." }
}
```

`verdict` is `safe`, `review` or `fraud`. `signals` combines the model's overall feature importance with how unusual this transaction's value is, so it is an explanation aid, not an exact attribution.

---

## 🔒 Privacy and security

- The API is stateless: it does not store or log transaction details, and responses under `/api/` are sent with `Cache-Control: no-store`.
- Input is validated strictly (types, ranges, no unknown fields) before it reaches the model.
- Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) are set on every response; CORS is limited to the configured origins (`CORS_ORIGINS`).
- Recent checks live only in the visitor's browser and can be cleared at any time.

---

## 🛠️ Technology stack

| Layer | Technologies |
| :--- | :--- |
| **Front end** | React 19, TypeScript, Vite 6, React Router 7, Tailwind CSS 4, Motion |
| **Back end** | Python 3.11, FastAPI, Pydantic v2, Uvicorn |
| **Machine learning** | scikit-learn 1.2.2 (StandardScaler + Random Forest), NumPy, joblib |
| **Testing** | pytest, FastAPI TestClient |
| **Packaging** | Docker (multi-stage) |

---

## 🙏 Credits

The trained model and the training notebook come from the original **UPI Fraud Detection** project by **Mandeep Kharb** ([project walkthrough on YouTube](https://www.youtube.com/watch?v=Zj5BvuGiDOg&t=1352s)). This repository keeps that model unchanged and replaces the original Flask page with the new React front end and FastAPI back end.

The data is the public PaySim "Online Payments Fraud Detection Dataset" on Kaggle (the notebook reads `PS_20174392719_1491204439457_log.csv`). It is about 490 MB and is not stored in this repository.

---

## ⚖️ Disclaimer

For education and research. UPI Guard does not move money, does not connect to any bank or UPI app, and is not a substitute for the protections your bank provides. If you have been defrauded in India, call the cyber-fraud helpline **1930** or report at [cybercrime.gov.in](https://cybercrime.gov.in).
