import random
from datetime import datetime, timedelta, timezone
from faker import Faker
import numpy as np

fake = Faker()

class DataGenerator:
    """Generate synthetic user data for churn prediction"""
    
    @staticmethod
    def generate_user_batch(batch_size=1000, start_id=0):
        """Generate a batch of synthetic users"""
        users = []
        
        for i in range(batch_size):
            user_id = start_id + i
            
            # Generate user registration date (last 2 years)
            days_ago = random.randint(1, 730)
            registration_date = datetime.now(timezone.utc) - timedelta(days=days_ago)
            
            # Demographics
            age = random.randint(18, 75)
            country = random.choice(['US', 'UK', 'CA', 'AU', 'DE', 'FR', 'IN', 'BR', 'JP', 'CN'])
            
            # Activity metrics (RFM)
            recency = random.randint(0, 90)  # Days since last activity
            frequency = random.randint(1, 100)  # Number of sessions
            monetary = round(random.uniform(10, 5000), 2)  # Total spend
            
            # Engagement metrics
            avg_session_duration = round(random.uniform(1, 120), 2)  # minutes
            pages_per_session = round(random.uniform(1, 20), 2)
            bounce_rate = round(random.uniform(0, 1), 2)
            
            # Transaction metrics
            total_transactions = random.randint(0, 50)
            avg_transaction_value = round(monetary / max(total_transactions, 1), 2)
            
            # Support metrics
            support_tickets = random.randint(0, 10)
            days_since_last_support = random.randint(0, 180)
            
            # Calculate churn probability based on features
            churn_score = 0
            
            # Recency factor (higher recency = higher churn)
            if recency > 60:
                churn_score += 0.3
            elif recency > 30:
                churn_score += 0.15
            
            # Frequency factor (lower frequency = higher churn)
            if frequency < 5:
                churn_score += 0.25
            elif frequency < 15:
                churn_score += 0.1
            
            # Monetary factor (lower spend = higher churn)
            if monetary < 50:
                churn_score += 0.2
            elif monetary < 200:
                churn_score += 0.1
            
            # Engagement factor
            if avg_session_duration < 5:
                churn_score += 0.15
            if bounce_rate > 0.7:
                churn_score += 0.1
            
            # Add randomness
            churn_score = min(1.0, churn_score + random.uniform(-0.1, 0.1))
            
            # Determine actual churn (1 = churned, 0 = active)
            churned = 1 if random.random() < churn_score else 0
            
            user = {
                "user_id": str(user_id),
                "registration_date": registration_date.isoformat(),
                "age": age,
                "country": country,
                "recency": recency,
                "frequency": frequency,
                "monetary": monetary,
                "avg_session_duration": avg_session_duration,
                "pages_per_session": pages_per_session,
                "bounce_rate": bounce_rate,
                "total_transactions": total_transactions,
                "avg_transaction_value": avg_transaction_value,
                "support_tickets": support_tickets,
                "days_since_last_support": days_since_last_support,
                "churned": churned,
                "churn_probability": round(churn_score, 3)
            }
            
            users.append(user)
        
        return users
    
    @staticmethod
    def generate_dataset(total_users=100000):
        """Generate complete dataset in batches"""
        batch_size = 10000
        all_users = []
        
        for i in range(0, total_users, batch_size):
            batch = DataGenerator.generate_user_batch(batch_size, start_id=i)
            all_users.extend(batch)
        
        return all_users
