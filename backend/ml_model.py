import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from lightgbm import LGBMClassifier
import joblib
from datetime import datetime, timezone
import os
from pathlib import Path

class ChurnPredictor:
    """ML model for churn prediction using LightGBM"""
    
    def __init__(self):
        self.model = None
        self.scaler = StandardScaler()
        self.label_encoders = {}
        self.feature_names = []
        self.feature_importance = {}
        self.model_path = Path("/app/backend/models")
        self.model_path.mkdir(exist_ok=True)
        
    def prepare_features(self, data, is_training=True):
        """Prepare features from raw data"""
        df = pd.DataFrame(data)
        
        # Encode categorical variables
        if 'country' in df.columns:
            if is_training:
                self.label_encoders['country'] = LabelEncoder()
                df['country_encoded'] = self.label_encoders['country'].fit_transform(df['country'])
            else:
                # Handle unseen categories
                df['country_encoded'] = df['country'].apply(
                    lambda x: self.label_encoders['country'].transform([x])[0] 
                    if x in self.label_encoders['country'].classes_ else -1
                )
        
        # Feature engineering
        df['rfm_score'] = df['recency'] * 0.3 + df['frequency'] * 0.3 + (df['monetary'] / 100) * 0.4
        df['engagement_score'] = df['avg_session_duration'] * df['pages_per_session'] * (1 - df['bounce_rate'])
        df['transaction_frequency'] = df['total_transactions'] / (df['recency'] + 1)
        df['support_ratio'] = df['support_tickets'] / (df['frequency'] + 1)
        df['value_per_session'] = df['monetary'] / (df['frequency'] + 1)
        
        # Select features for modeling
        feature_columns = [
            'age', 'recency', 'frequency', 'monetary',
            'avg_session_duration', 'pages_per_session', 'bounce_rate',
            'total_transactions', 'avg_transaction_value',
            'support_tickets', 'days_since_last_support',
            'country_encoded', 'rfm_score', 'engagement_score',
            'transaction_frequency', 'support_ratio', 'value_per_session'
        ]
        
        X = df[feature_columns]
        
        if is_training:
            self.feature_names = feature_columns
        
        return X, df
    
    def train(self, training_data):
        """Train the churn prediction model"""
        # Prepare features
        X, df = self.prepare_features(training_data, is_training=True)
        y = df['churned']
        
        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )
        
        # Scale features
        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)
        
        # Train LightGBM model (optimized for large datasets)
        self.model = LGBMClassifier(
            n_estimators=200,
            learning_rate=0.05,
            max_depth=7,
            num_leaves=31,
            min_child_samples=20,
            subsample=0.8,
            colsample_bytree=0.8,
            random_state=42,
            n_jobs=-1,
            verbose=-1
        )
        
        self.model.fit(X_train_scaled, y_train)
        
        # Calculate feature importance
        importances = self.model.feature_importances_
        self.feature_importance = {
            feature: float(importance) 
            for feature, importance in zip(self.feature_names, importances)
        }
        
        # Calculate metrics
        train_score = self.model.score(X_train_scaled, y_train)
        test_score = self.model.score(X_test_scaled, y_test)
        
        # Save model
        self.save_model()
        
        return {
            'train_accuracy': round(train_score, 4),
            'test_accuracy': round(test_score, 4),
            'feature_importance': sorted(
                self.feature_importance.items(), 
                key=lambda x: x[1], 
                reverse=True
            )[:10],
            'training_samples': len(X_train),
            'test_samples': len(X_test)
        }
    
    def predict(self, user_data):
        """Predict churn probability for users"""
        if self.model is None:
            raise ValueError("Model not trained. Please train the model first.")
        
        # Prepare features
        X, _ = self.prepare_features(user_data, is_training=False)
        X_scaled = self.scaler.transform(X)
        
        # Predict probabilities
        probabilities = self.model.predict_proba(X_scaled)[:, 1]
        predictions = self.model.predict(X_scaled)
        
        return [
            {
                'churn_probability': float(prob),
                'churn_prediction': int(pred),
                'risk_level': self._get_risk_level(prob)
            }
            for prob, pred in zip(probabilities, predictions)
        ]
    
    def _get_risk_level(self, probability):
        """Categorize churn risk"""
        if probability >= 0.7:
            return 'high'
        elif probability >= 0.4:
            return 'medium'
        else:
            return 'low'
    
    def save_model(self):
        """Save model and preprocessing objects"""
        timestamp = datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')
        
        joblib.dump(self.model, self.model_path / 'churn_model.pkl')
        joblib.dump(self.scaler, self.model_path / 'scaler.pkl')
        joblib.dump(self.label_encoders, self.model_path / 'label_encoders.pkl')
        joblib.dump(self.feature_names, self.model_path / 'feature_names.pkl')
        joblib.dump(self.feature_importance, self.model_path / 'feature_importance.pkl')
        
        # Also save versioned backup
        joblib.dump(self.model, self.model_path / f'churn_model_{timestamp}.pkl')
    
    def load_model(self):
        """Load saved model and preprocessing objects"""
        try:
            self.model = joblib.load(self.model_path / 'churn_model.pkl')
            self.scaler = joblib.load(self.model_path / 'scaler.pkl')
            self.label_encoders = joblib.load(self.model_path / 'label_encoders.pkl')
            self.feature_names = joblib.load(self.model_path / 'feature_names.pkl')
            self.feature_importance = joblib.load(self.model_path / 'feature_importance.pkl')
            return True
        except FileNotFoundError:
            return False
