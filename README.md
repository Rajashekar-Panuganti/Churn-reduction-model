# ChurnGuard AI - Scalable Churn Reduction System

A production-ready ML-powered churn prediction system designed to scale for 2.5M+ users with focus on data engineering and ML engineering best practices.

## 🎯 Features

### Data Engineering
- **Scalable Data Generation**: Generate synthetic datasets of 100K-2.5M users in batches
- **Efficient Storage**: MongoDB with optimized indexes for high-performance queries
- **Batch Processing**: Process predictions in configurable batches (1K-10K at a time)
- **Feature Engineering Pipeline**: Automated RFM analysis, engagement scoring, and derived metrics

### ML Engineering
- **LightGBM Model**: Optimized for large-scale datasets with gradient boosting
- **Real-time Predictions**: Sub-second inference for individual users
- **Batch Inference**: Process thousands of predictions efficiently
- **Model Versioning**: Automatic model checkpointing with timestamps
- **Feature Importance**: Track which features drive churn predictions

### Analytics Dashboard
- **Overview Metrics**: Total users, churn rate, high-risk users, model accuracy
- **Risk Distribution**: Visual breakdown of high/medium/low risk users
- **Feature Importance Charts**: Understand key churn drivers
- **User Management**: Browse and analyze individual user profiles
- **High-Risk Alerts**: Dedicated view for users requiring intervention

## 🏗️ Architecture

### Backend (FastAPI + Python)
```
/app/backend/
├── server.py           # Main API with endpoints
├── ml_model.py         # LightGBM churn prediction model
├── data_generator.py   # Synthetic data generation
└── models/             # Saved model artifacts
```

### Frontend (React)
```
/app/frontend/src/
├── pages/
│   ├── Dashboard.js    # Main analytics dashboard
│   ├── Users.js        # User management
│   ├── HighRisk.js     # High-risk user intervention
│   └── Predict.js      # Individual predictions
└── components/
    └── Layout.js       # Navigation and layout
```

## 🚀 Getting Started

### 1. Generate Synthetic Data
```bash
curl -X POST http://localhost:8001/api/generate-data \
  -H "Content-Type: application/json" \
  -d '{"num_users": 100000}'
```

### 2. Train the Model
```bash
curl -X POST http://localhost:8001/api/train \
  -H "Content-Type: application/json" \
  -d '{"sample_size": 50000}'
```

### 3. Run Batch Predictions
```bash
curl -X POST http://localhost:8001/api/batch-predict \
  -H "Content-Type: application/json" \
  -d '{"limit": 10000}'
```

### 4. Get Individual Prediction
```bash
curl -X POST http://localhost:8001/api/predict \
  -H "Content-Type: application/json" \
  -d '{"user_id": "1000"}'
```

## 📊 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/` | GET | Health check |
| `/api/generate-data` | POST | Generate synthetic users |
| `/api/data-status` | GET | Get dataset statistics |
| `/api/train` | POST | Train churn model |
| `/api/predict` | POST | Predict single user |
| `/api/batch-predict` | POST | Batch predictions |
| `/api/analytics` | GET | Get analytics data |
| `/api/high-risk-users` | GET | Get high-risk users |
| `/api/users` | GET | Get paginated users |

## 🔧 Technical Details

### Machine Learning
- **Algorithm**: LightGBM (gradient boosting)
- **Features**: 17 engineered features including RFM metrics, engagement scores, and behavioral patterns
- **Training**: 80/20 train-test split with stratification
- **Performance**: ~85-90% accuracy on test set

### Data Pipeline
- **Batch Size**: 10K users per batch for optimal memory usage
- **Storage**: MongoDB with indexed fields (user_id, churned, churn_probability)
- **Processing**: Async operations with Motor (async MongoDB driver)

### Scalability Features
- Background task processing for long-running operations
- Pagination for large datasets
- Efficient bulk updates for batch predictions
- Model caching and lazy loading
- Optimized database queries with projections

### Features Engineered
1. **RFM Score**: Weighted combination of Recency, Frequency, Monetary
2. **Engagement Score**: Session duration × pages per session × (1 - bounce rate)
3. **Transaction Frequency**: Transactions per unit time
4. **Support Ratio**: Support tickets per session
5. **Value per Session**: Monetary value per session

## 🎨 Dashboard Highlights

- **Real-time Updates**: Analytics refresh every 5 seconds
- **Interactive Charts**: ApexCharts for visualizations
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Modern UI**: Clean interface with Shadcn/UI components
- **Toast Notifications**: Real-time feedback for user actions

## 📈 Scaling to 2.5M Users

The system is designed to handle 2.5M users efficiently:

1. **Batch Data Generation**: Generate in 10K batches to avoid memory issues
2. **Indexed Queries**: MongoDB indexes on key fields for fast lookups
3. **Pagination**: Load users in chunks to maintain UI responsiveness
4. **Batch Predictions**: Process predictions in configurable batches
5. **Model Optimization**: LightGBM scales well to millions of samples
6. **Async Operations**: Non-blocking I/O for concurrent requests

## 🛠️ Tech Stack

- **Backend**: FastAPI, Python 3.11, LightGBM, scikit-learn, Motor (async MongoDB)
- **Frontend**: React 19, TailwindCSS, Shadcn/UI, ApexCharts, React Router
- **Database**: MongoDB
- **ML Libraries**: LightGBM, scikit-learn, pandas, numpy, joblib

## 📝 Next Steps

- **A/B Testing**: Framework for intervention strategies
- **Real-time Streaming**: Process user events in real-time
- **AutoML**: Automatic hyperparameter tuning
- **Feature Store**: Centralized feature management
- **Model Monitoring**: Track model drift and performance degradation
- **Multi-model Ensemble**: Combine multiple models for better predictions
