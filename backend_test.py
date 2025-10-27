import requests
import sys
import json
from datetime import datetime

class KrenchiseAPITester:
    def __init__(self, base_url="https://frychicken-hub.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Store created entities for cleanup and reference
        self.created_entities = {
            'users': [],
            'upcs': [],
            'counters': [],
            'categories': [],
            'items': [],
            'stock_requests': []
        }

    def log_result(self, test_name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name} - PASSED")
        else:
            print(f"❌ {test_name} - FAILED: {details}")
        
        self.test_results.append({
            'test': test_name,
            'success': success,
            'details': details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            
            if success:
                self.log_result(name, True)
                try:
                    return True, response.json() if response.text else {}
                except:
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                if response.text:
                    try:
                        error_data = response.json()
                        error_msg += f" - {error_data.get('detail', response.text)}"
                    except:
                        error_msg += f" - {response.text[:200]}"
                
                self.log_result(name, False, error_msg)
                return False, {}

        except Exception as e:
            self.log_result(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_auth_flow(self):
        """Test authentication flow"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION")
        print("="*50)
        
        # Test registration
        test_user_data = {
            "email": f"test_admin_{datetime.now().strftime('%H%M%S')}@krenchise.com",
            "password": "admin123",
            "name": "Test Admin",
            "role": "admin_pusat"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user = response['user']
            self.created_entities['users'].append(response['user'])
            print(f"   Registered user: {self.user['email']}")
        
        # Test login with existing user
        login_data = {
            "email": "admin@krenchise.com",
            "password": "admin123"
        }
        
        success, response = self.run_test(
            "User Login (existing user)",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user = response['user']
            print(f"   Logged in as: {self.user['email']}")
        
        # Test get current user
        self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )

    def test_upc_crud(self):
        """Test UPC CRUD operations"""
        print("\n" + "="*50)
        print("TESTING UPC MANAGEMENT")
        print("="*50)
        
        # Create UPC Pusat
        upc_pusat_data = {
            "name": "UPC Jakarta Pusat",
            "type": "pusat",
            "address": "Jl. Sudirman No. 1, Jakarta",
            "phone": "021-12345678"
        }
        
        success, response = self.run_test(
            "Create UPC Pusat",
            "POST",
            "upcs",
            200,
            data=upc_pusat_data
        )
        
        if success:
            self.created_entities['upcs'].append(response)
            upc_pusat_id = response['id']
            
            # Create UPC Non Pusat
            upc_non_pusat_data = {
                "name": "UPC Jakarta Selatan",
                "type": "non_pusat",
                "address": "Jl. Kemang No. 10, Jakarta",
                "phone": "021-87654321"
            }
            
            success, response = self.run_test(
                "Create UPC Non Pusat",
                "POST",
                "upcs",
                200,
                data=upc_non_pusat_data
            )
            
            if success:
                self.created_entities['upcs'].append(response)
                upc_non_pusat_id = response['id']
        
        # Get all UPCs
        self.run_test(
            "Get All UPCs",
            "GET",
            "upcs",
            200
        )
        
        # Get specific UPC
        if self.created_entities['upcs']:
            upc_id = self.created_entities['upcs'][0]['id']
            self.run_test(
                "Get Specific UPC",
                "GET",
                f"upcs/{upc_id}",
                200
            )
            
            # Update UPC
            update_data = {
                "name": "UPC Jakarta Pusat Updated",
                "type": "pusat",
                "address": "Jl. Sudirman No. 1A, Jakarta",
                "phone": "021-12345679"
            }
            
            self.run_test(
                "Update UPC",
                "PUT",
                f"upcs/{upc_id}",
                200,
                data=update_data
            )

    def test_counter_crud(self):
        """Test Counter CRUD operations"""
        print("\n" + "="*50)
        print("TESTING COUNTER MANAGEMENT")
        print("="*50)
        
        if not self.created_entities['upcs']:
            print("❌ No UPCs available for Counter testing")
            return
        
        upc_id = self.created_entities['upcs'][0]['id']
        
        # Create Counter
        counter_data = {
            "name": "Counter Sudirman 1",
            "upc_id": upc_id,
            "address": "Mall Sudirman Lt. 1",
            "phone": "021-11111111"
        }
        
        success, response = self.run_test(
            "Create Counter",
            "POST",
            "counters",
            200,
            data=counter_data
        )
        
        if success:
            self.created_entities['counters'].append(response)
        
        # Get all Counters
        self.run_test(
            "Get All Counters",
            "GET",
            "counters",
            200
        )
        
        # Get Counters by UPC
        self.run_test(
            "Get Counters by UPC",
            "GET",
            f"counters?upc_id={upc_id}",
            200
        )
        
        if self.created_entities['counters']:
            counter_id = self.created_entities['counters'][0]['id']
            
            # Get specific Counter
            self.run_test(
                "Get Specific Counter",
                "GET",
                f"counters/{counter_id}",
                200
            )
            
            # Update Counter
            update_data = {
                "name": "Counter Sudirman 1 Updated",
                "upc_id": upc_id,
                "address": "Mall Sudirman Lt. 2",
                "phone": "021-22222222"
            }
            
            self.run_test(
                "Update Counter",
                "PUT",
                f"counters/{counter_id}",
                200,
                data=update_data
            )

    def test_category_and_items_crud(self):
        """Test Category and Items CRUD operations"""
        print("\n" + "="*50)
        print("TESTING CATEGORIES & ITEMS MANAGEMENT")
        print("="*50)
        
        # Create Category
        category_data = {
            "name": "Ayam Goreng",
            "description": "Berbagai varian ayam goreng"
        }
        
        success, response = self.run_test(
            "Create Category",
            "POST",
            "categories",
            200,
            data=category_data
        )
        
        if success:
            self.created_entities['categories'].append(response)
            category_id = response['id']
            
            # Create Item
            item_data = {
                "name": "Ayam Goreng Original",
                "category_id": category_id,
                "unit": "pcs",
                "base_price": 15000,
                "description": "Ayam goreng dengan bumbu original",
                "min_stock": 10
            }
            
            success, response = self.run_test(
                "Create Item",
                "POST",
                "items",
                200,
                data=item_data
            )
            
            if success:
                self.created_entities['items'].append(response)
        
        # Get all Categories
        self.run_test(
            "Get All Categories",
            "GET",
            "categories",
            200
        )
        
        # Get all Items
        self.run_test(
            "Get All Items",
            "GET",
            "items",
            200
        )
        
        if self.created_entities['items']:
            item_id = self.created_entities['items'][0]['id']
            
            # Get specific Item
            self.run_test(
                "Get Specific Item",
                "GET",
                f"items/{item_id}",
                200
            )
            
            # Update Item
            update_data = {
                "name": "Ayam Goreng Original Premium",
                "category_id": self.created_entities['categories'][0]['id'],
                "unit": "pcs",
                "base_price": 18000,
                "description": "Ayam goreng premium dengan bumbu original",
                "min_stock": 15
            }
            
            self.run_test(
                "Update Item",
                "PUT",
                f"items/{item_id}",
                200,
                data=update_data
            )

    def test_stock_request_flow(self):
        """Test Stock Request workflow"""
        print("\n" + "="*50)
        print("TESTING STOCK REQUEST WORKFLOW")
        print("="*50)
        
        if not (self.created_entities['counters'] and self.created_entities['upcs'] and self.created_entities['items']):
            print("❌ Missing required entities for Stock Request testing")
            return
        
        counter_id = self.created_entities['counters'][0]['id']
        upc_id = self.created_entities['upcs'][0]['id']
        item = self.created_entities['items'][0]
        
        # Create Stock Request
        request_data = {
            "from_type": "counter",
            "from_id": counter_id,
            "to_id": upc_id,
            "items": [{
                "item_id": item['id'],
                "item_name": item['name'],
                "quantity": 50,
                "unit": item['unit']
            }],
            "notes": "Stok menipis, perlu restock segera"
        }
        
        success, response = self.run_test(
            "Create Stock Request",
            "POST",
            "stock-requests",
            200,
            data=request_data
        )
        
        if success:
            self.created_entities['stock_requests'].append(response)
            request_id = response['id']
            
            # Get all Stock Requests
            self.run_test(
                "Get All Stock Requests",
                "GET",
                "stock-requests",
                200
            )
            
            # Get pending requests
            self.run_test(
                "Get Pending Requests",
                "GET",
                "stock-requests?status=pending",
                200
            )
            
            # Approve Stock Request
            self.run_test(
                "Approve Stock Request",
                "PUT",
                f"stock-requests/{request_id}/approve",
                200
            )
            
            # Deliver Stock Request
            self.run_test(
                "Deliver Stock Request",
                "PUT",
                f"stock-requests/{request_id}/deliver",
                200
            )

    def test_dashboard_and_reports(self):
        """Test Dashboard and Reports endpoints"""
        print("\n" + "="*50)
        print("TESTING DASHBOARD & REPORTS")
        print("="*50)
        
        # Dashboard stats
        self.run_test(
            "Get Dashboard Stats",
            "GET",
            "dashboard/stats",
            200
        )
        
        # Dashboard analytics
        self.run_test(
            "Get Dashboard Analytics",
            "GET",
            "dashboard/analytics",
            200
        )
        
        # Financial report
        self.run_test(
            "Get Financial Report",
            "GET",
            "reports/financial",
            200
        )
        
        # Performance report
        self.run_test(
            "Get Performance Report",
            "GET",
            "reports/performance",
            200
        )
        
        # Notifications
        self.run_test(
            "Get Notifications",
            "GET",
            "notifications",
            200
        )
        
        # Transactions
        self.run_test(
            "Get Transactions",
            "GET",
            "transactions",
            200
        )

    def test_error_cases(self):
        """Test error handling"""
        print("\n" + "="*50)
        print("TESTING ERROR HANDLING")
        print("="*50)
        
        # Test unauthorized access (without token)
        temp_token = self.token
        self.token = None
        
        self.run_test(
            "Unauthorized Access",
            "GET",
            "upcs",
            401
        )
        
        self.token = temp_token
        
        # Test invalid endpoints
        self.run_test(
            "Invalid Endpoint",
            "GET",
            "invalid-endpoint",
            404
        )
        
        # Test invalid UPC ID
        self.run_test(
            "Get Non-existent UPC",
            "GET",
            "upcs/invalid-id",
            404
        )

    def cleanup_test_data(self):
        """Clean up created test data"""
        print("\n" + "="*50)
        print("CLEANING UP TEST DATA")
        print("="*50)
        
        # Delete in reverse order of creation
        for counter in self.created_entities['counters']:
            self.run_test(
                f"Delete Counter {counter['name']}",
                "DELETE",
                f"counters/{counter['id']}",
                200
            )
        
        for item in self.created_entities['items']:
            self.run_test(
                f"Delete Item {item['name']}",
                "DELETE",
                f"items/{item['id']}",
                200
            )
        
        for category in self.created_entities['categories']:
            self.run_test(
                f"Delete Category {category['name']}",
                "DELETE",
                f"categories/{category['id']}",
                200
            )
        
        for upc in self.created_entities['upcs']:
            self.run_test(
                f"Delete UPC {upc['name']}",
                "DELETE",
                f"upcs/{upc['id']}",
                200
            )

    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting Krenchise API Testing...")
        print(f"Backend URL: {self.base_url}")
        
        try:
            self.test_auth_flow()
            self.test_upc_crud()
            self.test_counter_crud()
            self.test_category_and_items_crud()
            self.test_stock_request_flow()
            self.test_dashboard_and_reports()
            self.test_error_cases()
            
            # Cleanup (optional - comment out if you want to keep test data)
            # self.cleanup_test_data()
            
        except Exception as e:
            print(f"❌ Test execution failed: {str(e)}")
        
        # Print final results
        print("\n" + "="*60)
        print("FINAL TEST RESULTS")
        print("="*60)
        print(f"📊 Tests passed: {self.tests_passed}/{self.tests_run}")
        print(f"📈 Success rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "No tests run")
        
        if self.tests_passed < self.tests_run:
            print("\n❌ FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"   • {result['test']}: {result['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = KrenchiseAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())