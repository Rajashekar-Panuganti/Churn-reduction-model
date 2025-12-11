from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime, timezone
import asyncio

from data_generator import DataGenerator
from ml_model import ChurnPredictor

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Initialize ML model
ml_model = ChurnPredictor()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    registration_date: str
    age: int
    country: str
    recency: int
    frequency: int
    monetary: float
    avg_session_duration: float
    pages_per_session: float
    bounce_rate: float
    total_transactions: int
    avg_transaction_value: float
    support_tickets: int
    days_since_last_support: int
    churned: Optional[int] = None
    churn_probability: Optional[float] = None
    predicted_churn_probability: Optional[float] = None
    predicted_risk_level: Optional[str] = None

class PredictionRequest(BaseModel):
    user_id: str

class BatchPredictionRequest(BaseModel):
    limit: Optional[int] = 1000

class DataGenerationRequest(BaseModel):
    num_users: int = Field(default=10000, ge=100, le=100000)

class TrainingRequest(BaseModel):
    sample_size: Optional[int] = Field(default=50000, ge=1000, le=500000)

# Background task for data generation
async def generate_and_store_data(num_users: int):
    """Generate synthetic data and store in MongoDB"""
    try:
        # Clear existing data
        await db.users.delete_many({})
        
        # Generate data in batches
        batch_size = 10000
        for i in range(0, num_users, batch_size):
            current_batch = min(batch_size, num_users - i)
            users = DataGenerator.generate_user_batch(current_batch, start_id=i)
            await db.users.insert_many(users)
            logging.info(f"Generated and stored {i + current_batch}/{num_users} users")
        
        # Create indexes for performance
        await db.users.create_index("user_id", unique=True)
        await db.users.create_index("churned")
        await db.users.create_index("churn_probability")
        
        logging.info(f"Data generation complete: {num_users} users")
    except Exception as e:
        logging.error(f"Error generating data: {str(e)}")

# API Endpoints
@api_router.get("/")
async def root():
    return {"message": "Churn Reduction Model API", "status": "active"}

@api_router.post("/generate-data")
async def generate_data(request: DataGenerationRequest, background_tasks: BackgroundTasks):
    """Generate synthetic user data"""
    background_tasks.add_task(generate_and_store_data, request.num_users)
    return {
        "status": "started",
        "message": f"Generating {request.num_users} synthetic users in background",
        "num_users": request.num_users
    }

@api_router.get("/data-status")
async def get_data_status():
    """Get current data statistics"""
    total_users = await db.users.count_documents({})
    churned_users = await db.users.count_documents({"churned": 1})
    active_users = total_users - churned_users
    
    return {
        "total_users": total_users,
        "active_users": active_users,
        "churned_users": churned_users,
        "churn_rate": round(churned_users / total_users, 4) if total_users > 0 else 0
    }

@api_router.post("/train")
async def train_model(request: TrainingRequest):
    """Train the churn prediction model"""
    try:
        # Fetch training data
        users = await db.users.find({}, {"_id": 0}).limit(request.sample_size).to_list(request.sample_size)
        
        if len(users) < 100:
            raise HTTPException(status_code=400, detail="Insufficient data. Generate data first.")
        
        # Train model
        metrics = ml_model.train(users)
        
        # Store model metadata
        model_info = {
            "trained_at": datetime.now(timezone.utc).isoformat(),
            "training_samples": metrics['training_samples'],
            "test_accuracy": metrics['test_accuracy'],
            "train_accuracy": metrics['train_accuracy']
        }
        await db.model_metadata.insert_one(model_info)
        
        return {
            "status": "success",
            "message": "Model trained successfully",
            **metrics
        }
    except Exception as e:
        logging.error(f"Training error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/predict")
async def predict_churn(request: PredictionRequest):
    """Predict churn for a single user"""
    try:
        if not ml_model.model:
            success = ml_model.load_model()
            if not success:
                raise HTTPException(status_code=400, detail="Model not trained. Train the model first.")
        
        # Fetch user data
        user = await db.users.find_one({"user_id": request.user_id}, {"_id": 0})
        
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Predict
        prediction = ml_model.predict([user])[0]
        
        # Update user with prediction
        await db.users.update_one(
            {"user_id": request.user_id},
            {"$set": {
                "predicted_churn_probability": prediction['churn_probability'],
                "predicted_risk_level": prediction['risk_level']
            }}
        )
        
        return {
            "user_id": request.user_id,
            **prediction,
            "user_data": user
        }
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Prediction error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/batch-predict")
async def batch_predict(request: BatchPredictionRequest):
    """Batch prediction for multiple users"""
    try:
        if not ml_model.model:
            success = ml_model.load_model()
            if not success:
                raise HTTPException(status_code=400, detail="Model not trained. Train the model first.")
        
        # Fetch users without predictions
        users = await db.users.find(
            {"predicted_churn_probability": {"$exists": False}},
            {"_id": 0}
        ).limit(request.limit).to_list(request.limit)
        
        if not users:
            return {"status": "complete", "message": "All users have predictions", "predicted": 0}
        
        # Predict
        predictions = ml_model.predict(users)
        
        # Update users with predictions
        from pymongo import UpdateOne
        bulk_operations = []
        for user, prediction in zip(users, predictions):
            bulk_operations.append(
                UpdateOne(
                    {"user_id": user['user_id']},
                    {"$set": {
                        "predicted_churn_probability": prediction['churn_probability'],
                        "predicted_risk_level": prediction['risk_level']
                    }}
                )
            )
        
        if bulk_operations:
            await db.users.bulk_write(bulk_operations)
        
        return {
            "status": "success",
            "predicted": len(predictions),
            "message": f"Predicted churn for {len(predictions)} users"
        }
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Batch prediction error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/analytics")
async def get_analytics():
    """Get analytics and insights"""
    try:
        total_users = await db.users.count_documents({})
        
        if total_users == 0:
            return {"message": "No data available"}
        
        # Risk distribution
        high_risk = await db.users.count_documents({"predicted_risk_level": "high"})
        medium_risk = await db.users.count_documents({"predicted_risk_level": "medium"})
        low_risk = await db.users.count_documents({"predicted_risk_level": "low"})
        
        # Churn statistics
        churned_users = await db.users.count_documents({"churned": 1})
        active_users = total_users - churned_users
        
        # Average metrics
        pipeline = [
            {"$group": {
                "_id": None,
                "avg_monetary": {"$avg": "$monetary"},
                "avg_frequency": {"$avg": "$frequency"},
                "avg_recency": {"$avg": "$recency"}
            }}
        ]
        avg_metrics = await db.users.aggregate(pipeline).to_list(1)
        
        # Model info
        model_info = await db.model_metadata.find_one({}, {"_id": 0}, sort=[("trained_at", -1)])
        
        # Feature importance
        feature_importance = []
        if ml_model.feature_importance:
            feature_importance = sorted(
                ml_model.feature_importance.items(),
                key=lambda x: x[1],
                reverse=True
            )[:8]
        
        return {
            "total_users": total_users,
            "active_users": active_users,
            "churned_users": churned_users,
            "churn_rate": round(churned_users / total_users, 4) if total_users > 0 else 0,
            "risk_distribution": {
                "high": high_risk,
                "medium": medium_risk,
                "low": low_risk
            },
            "average_metrics": avg_metrics[0] if avg_metrics else {},
            "model_info": model_info,
            "feature_importance": feature_importance
        }
    except Exception as e:
        logging.error(f"Analytics error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/high-risk-users")
async def get_high_risk_users(limit: int = 50):
    """Get high-risk users for intervention"""
    try:
        users = await db.users.find(
            {"predicted_risk_level": "high"},
            {"_id": 0}
        ).sort("predicted_churn_probability", -1).limit(limit).to_list(limit)
        
        return {
            "count": len(users),
            "users": users
        }
    except Exception as e:
        logging.error(f"Error fetching high-risk users: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/users")
async def get_users(skip: int = 0, limit: int = 50):
    """Get paginated user list"""
    try:
        users = await db.users.find({}, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
        total = await db.users.count_documents({})
        
        return {
            "users": users,
            "total": total,
            "skip": skip,
            "limit": limit
        }
    except Exception as e:
        logging.error(f"Error fetching users: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    """Load model on startup if available"""
    ml_model.load_model()
    logger.info("Churn Prediction API started")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
