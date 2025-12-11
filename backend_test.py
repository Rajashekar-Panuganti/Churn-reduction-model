import requests
import sys
import time
import json
from datetime import datetime

class ChurnModelAPITester:
    def __init__(self, base_url="https://churn-buster-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, timeout=30):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")
                self.failed_tests.append({
                    'test': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'response': response.text[:200]
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                'test': name,
                'error': str(e)
            })
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "", 200)

    def test_data_status(self):
        """Test data status endpoint"""
        return self.run_test("Data Status", "GET", "data-status", 200)

    def test_generate_data(self, num_users=10000):
        """Test data generation endpoint"""
        return self.run_test(
            "Generate Data",
            "POST",
            "generate-data",
            200,
            data={"num_users": num_users}
        )

    def wait_for_data_generation(self, target_users=10000, max_wait=120):
        """Wait for data generation to complete"""
        print(f"\n⏳ Waiting for data generation to complete (target: {target_users} users)...")
        start_time = time.time()
        
        while time.time() - start_time < max_wait:
            success, data = self.test_data_status()
            if success and data.get('total_users', 0) >= target_users:
                print(f"✅ Data generation complete: {data['total_users']} users")
                return True
            print(f"   Current users: {data.get('total_users', 0)}/{target_users}")
            time.sleep(5)
        
        print(f"❌ Data generation timeout after {max_wait}s")
        return False

    def test_train_model(self, sample_size=10000):
        """Test model training endpoint"""
        return self.run_test(
            "Train Model",
            "POST",
            "train",
            200,
            data={"sample_size": sample_size}
        )

    def test_predict_single_user(self, user_id="0"):
        """Test single user prediction"""
        return self.run_test(
            "Single User Prediction",
            "POST",
            "predict",
            200,
            data={"user_id": user_id}
        )

    def test_batch_predict(self, limit=1000):
        """Test batch prediction"""
        return self.run_test(
            "Batch Prediction",
            "POST",
            "batch-predict",
            200,
            data={"limit": limit}
        )

    def test_analytics(self):
        """Test analytics endpoint"""
        return self.run_test("Analytics", "GET", "analytics", 200)

    def test_high_risk_users(self, limit=50):
        """Test high-risk users endpoint"""
        return self.run_test("High Risk Users", "GET", f"high-risk-users?limit={limit}", 200)

    def test_users_pagination(self, skip=0, limit=50):
        """Test users pagination endpoint"""
        return self.run_test("Users Pagination", "GET", f"users?skip={skip}&limit={limit}", 200)

def main():
    print("🚀 Starting Churn Model API Testing...")
    tester = ChurnModelAPITester()

    # Test 1: Root endpoint
    tester.test_root_endpoint()

    # Test 2: Initial data status
    print("\n📊 Checking initial data status...")
    success, initial_status = tester.test_data_status()
    initial_users = initial_status.get('total_users', 0) if success else 0
    print(f"Initial users in database: {initial_users}")

    # Test 3: Generate data if needed
    if initial_users < 10000:
        print(f"\n🔄 Generating data (need {10000 - initial_users} more users)...")
        success, _ = tester.test_generate_data(10000)
        if success:
            # Wait for data generation to complete
            if not tester.wait_for_data_generation(10000):
                print("❌ Data generation failed, stopping tests")
                return 1
        else:
            print("❌ Failed to start data generation")
            return 1
    else:
        print("✅ Sufficient data already exists")

    # Test 4: Verify data status after generation
    success, data_status = tester.test_data_status()
    if success:
        print(f"✅ Data verification: {data_status['total_users']} users, {data_status['churn_rate']*100:.2f}% churn rate")

    # Test 5: Train model
    print("\n🧠 Training ML model...")
    success, train_result = tester.test_train_model(10000)
    if success:
        print(f"✅ Model trained - Accuracy: {train_result.get('test_accuracy', 0)*100:.2f}%")

    # Test 6: Single user prediction
    print("\n🎯 Testing single user prediction...")
    tester.test_predict_single_user("0")

    # Test 7: Batch prediction
    print("\n📦 Testing batch prediction...")
    tester.test_batch_predict(1000)

    # Test 8: Analytics
    print("\n📈 Testing analytics...")
    success, analytics = tester.test_analytics()
    if success:
        print(f"✅ Analytics: {analytics.get('total_users', 0)} users, {analytics.get('risk_distribution', {}).get('high', 0)} high-risk")

    # Test 9: High-risk users
    print("\n⚠️ Testing high-risk users...")
    success, high_risk = tester.test_high_risk_users(50)
    if success:
        print(f"✅ High-risk users: {high_risk.get('count', 0)} found")

    # Test 10: Users pagination
    print("\n👥 Testing users pagination...")
    success, users_page = tester.test_users_pagination(0, 50)
    if success:
        print(f"✅ Users pagination: {len(users_page.get('users', []))} users returned")

    # Print final results
    print(f"\n📊 Final Results:")
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if tester.failed_tests:
        print(f"\n❌ Failed tests:")
        for failure in tester.failed_tests:
            print(f"  - {failure}")

    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())